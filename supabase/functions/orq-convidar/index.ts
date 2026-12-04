// Orchestra — convite de acesso por e-mail (só a coordenação chama).
// Corpo: { usuario: 'u…', email: 'x@y', nome?: '…', reenviar?: boolean, modo?: 'email' | 'link' }
// modo 'link': não envia e-mail — devolve o link (convite ou nova senha) para a coordenação mandar como quiser.
// Conta nova  → auth.admin.inviteUserByEmail (o e-mail leva a pessoa a criar a senha).
// Conta antiga → e-mail de redefinição de senha (a pessoa entra e cria a senha de novo).
// O e-mail sai pelo SMTP configurado no projeto (Authentication → Emails → SMTP).
import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const URL_APP = Deno.env.get('ORQ_URL_APP') ?? 'https://orchestra-rede.vercel.app';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const resp = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return resp({ ok: true });
  try {
    const url = Deno.env.get('SUPABASE_URL')!, srv = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    if (!jwt) return resp({ erro: 'Não autenticado.' }, 401);
    const quem = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${jwt}` } } });
    const { data: eu, error: e0 } = await quem.rpc('orq_eu');
    if (e0 || !eu || eu.nivel !== 'admin') return resp({ erro: 'Só a coordenação envia convites.' }, 403);

    const { usuario, email: em, reenviar, modo } = await req.json();
    const email = String(em ?? '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^u[\w-]+$/.test(String(usuario ?? ''))) return resp({ erro: 'Informe um e-mail válido e o usuário.' }, 400);

    const adm = createClient(url, srv, { auth: { persistSession: false } });
    // o e-mail já pertence a outro usuário da plataforma?
    const { data: outro } = await adm.from('orq_perfis').select('usuario_id').eq('email', email).maybeSingle();
    if (outro && outro.usuario_id !== usuario) return resp({ erro: 'Este e-mail já dá acesso a outra pessoa da rede.' }, 409);

    const destino = URL_APP + '/?senha=1';
    if (modo === 'link') {
      // conta nova: registra o convite (o gatilho cria o perfil quando a conta nasce) e gera o link de convite sem e-mail
      if (!outro) await adm.from('orq_convites').upsert({ email, usuario_id: usuario, admin: false, convidado_em: new Date().toISOString() });
      let r = await adm.auth.admin.generateLink({ type: outro ? 'recovery' : 'invite', email, options: { redirectTo: destino } });
      if (r.error && !outro && /already|registered|exists/i.test(r.error.message)) {
        // a conta já existia no Auth sem perfil: liga o perfil e gera link de nova senha
        const { data: lista } = await adm.auth.admin.listUsers({ page: 1, perPage: 1000 });
        const u = lista?.users.find((x) => (x.email ?? '').toLowerCase() === email);
        if (u) { await adm.from('orq_perfis').upsert({ id: u.id, usuario_id: usuario, email, admin: false }); await adm.from('orq_convites').delete().eq('email', email); }
        r = await adm.auth.admin.generateLink({ type: 'recovery', email, options: { redirectTo: destino } });
      }
      if (r.error) return resp({ erro: traduz(r.error.message) }, 502);
      return resp({ ok: true, modo: 'link', link: r.data.properties.action_link, novo: !outro });
    }

    if (outro) {
      // já tem conta: manda o e-mail de criar/redefinir a senha
      const { error } = await quem.auth.resetPasswordForEmail(email, { redirectTo: URL_APP + '/?senha=1' });
      if (error) return resp({ erro: traduz(error.message) }, 502);
      return resp({ ok: true, modo: 'senha' });
    }
    await adm.from('orq_convites').upsert({ email, usuario_id: usuario, admin: false, convidado_em: new Date().toISOString() });
    const { error } = await adm.auth.admin.inviteUserByEmail(email, { redirectTo: URL_APP + '/?senha=1' });
    if (error) {
      // conta já existia no Auth sem perfil (ex.: convite antigo): liga o perfil e manda redefinição
      if (/already|registered|exists/i.test(error.message)) {
        const { data: lista } = await adm.auth.admin.listUsers({ page: 1, perPage: 1000 });
        const u = lista?.users.find((x) => (x.email ?? '').toLowerCase() === email);
        if (u) {
          await adm.from('orq_perfis').upsert({ id: u.id, usuario_id: usuario, email, admin: false });
          await adm.from('orq_convites').delete().eq('email', email);
          const { error: e2 } = await quem.auth.resetPasswordForEmail(email, { redirectTo: URL_APP + '/?senha=1' });
          if (e2) return resp({ erro: traduz(e2.message) }, 502);
          return resp({ ok: true, modo: 'senha' });
        }
      }
      return resp({ erro: traduz(error.message) }, 502);
    }
    return resp({ ok: true, modo: reenviar ? 'reenvio' : 'convite' });
  } catch (e) {
    return resp({ erro: 'Falha no convite: ' + (e as Error).message }, 500);
  }
});

function traduz(m: string) {
  if (/rate limit/i.test(m)) return 'Limite de e-mails por hora atingido. Tente mais tarde ou configure o SMTP próprio no Supabase.';
  if (/sending|smtp|mail/i.test(m)) return 'O Supabase não conseguiu enviar o e-mail. Confira o SMTP em Authentication → Emails.';
  return m;
}
