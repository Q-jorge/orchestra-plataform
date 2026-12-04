
/* =====================================================================
   NUVEM — login por pessoa e banco de dados central (Supabase próprio).
   O app continua trabalhando sobre S; esta camada:
     · entra com e-mail e senha (convite → "crie sua senha"; "esqueci a senha");
     · monta S a partir das linhas que o banco libera para o meu nível
       (orq_carregar aplica a matriz de acesso no servidor);
     · a cada save(), manda só as linhas que mudaram (orq_gravar decide,
       linha a linha, o que eu posso gravar; o que for recusado volta ao
       que está no banco e não é reenviado);
     · busca o que os outros mudaram a cada 25 s e quando a aba volta.
   ?demo=1 continua abrindo o protótipo local com os dados de exemplo.
   ===================================================================== */
const NUVEM = {
  url: 'https://nszbtgdqfwmepwpiffxx.supabase.co',
  chave: 'sb_publishable_oYKo-62bbEH-Uxslzq0pGg_6cSm6Zzc',  // chave publishable do projeto (pública por natureza)
  sdk: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js',
};
const NV = { sb:null, eu:null, srv:new Map(), recusa:{}, desde:null, pronto:false, timer:null, envio:null, enviando:false, estado:'ok', ultimoEnvio:null, hashInicial: location.hash };
const COL_ARR = ['membros','usuarios','clientes','ops','projetos','prosp','networking','encontros','news','campanhas','eventos','disparos','pecas','sugestoes','importacoes','nps'];
const COL_OBJ = ['acesso','config','estrutura','tutCoord','migr','paaSync','padroes','alertas','mensagens'];
const LOCAL_SO = ['lido','dispVisto'];               // ficam só neste navegador, por pessoa

/* ---------- JSON canônico (o jsonb do banco reordena as chaves) ---------- */
function canon(o){ if(o===null||typeof o!=='object') return JSON.stringify(o===undefined?null:o);
  if(Array.isArray(o)) return '['+o.map(canon).join(',')+']';
  return '{'+Object.keys(o).filter(k=>o[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canon(o[k])).join(',')+'}'; }
const chaveL = (c,i) => c+'\u0001'+i;
const semId = d => { if(!d||typeof d!=='object') return d; const {_id, ...r}=d; return r; };

/* ---------- S → linhas ---------- */
function linhasDe(st){
  const m=new Map(); const put=(c,i,d)=>m.set(chaveL(c,i),{c,i:String(i),d});
  COL_ARR.forEach(c=>(st[c]||[]).forEach(o=>{ if(o&&o.id!=null) put(c,o.id,o); }));
  COL_OBJ.forEach(k=>{ if(st[k]!==undefined) put('obj',k,{v:st[k]}); });
  if(st.mensal){ const {resp, ...resto}=st.mensal; put('obj','mensal',{v:resto});
    Object.entries(resp||{}).forEach(([ci,porM])=>Object.entries(porM||{}).forEach(([mid,r])=>{ if(r) put('mensal_resp',ci+'|'+mid,r); })); }
  if(st.inter){ const I=st.inter; const us=new Set([st.me, ...Object.keys(I.lidos||{}), ...Object.values(I.likes||{}).flat()]);
    // compartilhamentos: o total por chave é a soma por pessoa; a diferença nova é minha
    const outros={}; NV.srv.forEach((d,k)=>{ if(k.startsWith('inter_u\u0001') && k!==chaveL('inter_u',st.me)) Object.entries(d.shares||{}).forEach(([ch,n])=>outros[ch]=(outros[ch]||0)+n); });
    us.forEach(u=>{ if(!u) return;
      const shares = u===st.me ? Object.fromEntries(Object.entries(I.shares||{}).map(([ch,n])=>[ch,n-(outros[ch]||0)]).filter(([,n])=>n>0)) : ((NV.srv.get(chaveL('inter_u',u))||{}).shares||{});
      put('inter_u',u,{lidos:(I.lidos||{})[u]||{}, likes:Object.keys(I.likes||{}).filter(ch=>(I.likes[ch]||[]).includes(u)).sort(), shares}); }); }
  return m;
}

/* ---------- linhas do banco → S ---------- */
function aplicarLinha(st, c, i, d){
  if(COL_ARR.includes(c)){ const a=st[c]=st[c]||[]; const ix=a.findIndex(o=>String(o.id)===i);
    if(d==null){ if(ix>=0) a.splice(ix,1); } else if(ix>=0) a[ix]=d; else a.push(d); return; }
  if(c==='obj'){ if(i==='mensal'){ const resp=(st.mensal&&st.mensal.resp)||{}; st.mensal=Object.assign({avisos:[],excecao:{}}, d?d.v:{}, {resp}); } else if(d) st[i]=d.v; return; }
  if(c==='mensal_resp'){ const [ci,mid]=i.split('|'); st.mensal=st.mensal||{resp:{},avisos:[],excecao:{}}; st.mensal.resp=st.mensal.resp||{};
    if(d==null){ if(st.mensal.resp[ci]) delete st.mensal.resp[ci][mid]; } else (st.mensal.resp[ci]=st.mensal.resp[ci]||{})[mid]=d; return; }
  if(c==='inter_u'){ remontarInter(st); return; }
}
function remontarInter(st){
  const I={lidos:{},likes:{},shares:{}};
  NV.srv.forEach((d,k)=>{ if(!k.startsWith('inter_u\u0001')) return; const u=k.slice(8);
    if(d.lidos&&Object.keys(d.lidos).length) I.lidos[u]=structuredClone(d.lidos);
    (d.likes||[]).forEach(ch=>(I.likes[ch]=I.likes[ch]||[]).push(u));
    Object.entries(d.shares||{}).forEach(([ch,n])=>I.shares[ch]=(I.shares[ch]||0)+n); });
  st.inter=I;
}
function baseVazia(){
  const s=seed();
  COL_ARR.forEach(k=>s[k]=[]);
  Object.assign(s.config,{whatsGrupo:'',emailLista:'',linkStudio:'',linkGestiona:''});
  s.mensal={resp:{},avisos:[],excecao:{}}; s.inter={lidos:{},likes:{},shares:{}};
  s.migr={prosp2:1,projInd:1,relatos:1}; s.tutCoord={flags:{},checks:{},ordem13:true};
  s.estrutura=undefined; s.lido={}; s.dispVisto={};
  return s;
}
function montarEstado(linhas){
  NV.srv=new Map(); const st=baseVazia();
  const vazio=!linhas.some(l=>l.c==='obj'&&l.i==='acesso'&&l.v);
  linhas.forEach(l=>{ if(l.v&&!l.a) NV.srv.set(chaveL(l.c,l.i), l.c==='mensal_resp'||l.c==='inter_u'?semId(l.d):l.d); });
  // a tela recebe uma cópia: editar S não pode mexer no que o banco tem (senão a diferença some e nada é enviado)
  NV.srv.forEach((d,k)=>{ const [c,i]=k.split('\u0001'); if(c!=='inter_u') aplicarLinha(st,c,i,structuredClone(d)); });
  remontarInter(st);
  if(!st.estrutura){ st.estrutura=seedEstrutura(); (st.estrutura.nos||[]).forEach(n=>{ n.resp=null; n.apoio=[]; (n.inds||[]).forEach(x=>{ if('real' in x) x.real=null; }); }); }
  st.me=NV.eu.usuario;
  if(!st.usuarios.some(u=>u.id===st.me)) st.usuarios.push({id:st.me, nome:nomeDoEmail(NV.eu.email), membro:NV.eu.membro||null, admin:NV.eu.nivel==='admin', email:NV.eu.email});
  try{ const loc=JSON.parse(localStorage.getItem('orchestra_real_local_'+st.me)||'{}'); LOCAL_SO.forEach(k=>{ if(loc[k]) st[k]=loc[k]; }); }catch(e){}
  return {st, vazio};
}
const nomeDoEmail = e => String(e||'').split('@')[0].replace(/[._-]+/g,' ').replace(/\b\w/g,x=>x.toUpperCase());

/* ---------- servidor ---------- */
async function rpc(nome, args){ const {data,error}=await NV.sb.rpc(nome, args||{}); if(error) throw error; return data; }
async function puxar(total){
  const r=await rpc('orq_carregar', {desde: total?null:NV.desde});
  NV.desde=r.agora; return r;
}
/* duas contas no mesmo navegador dividem a mesma sessão: esta janela passaria a gravar como a outra pessoa */
async function contaTrocada(){
  if(!NV.uid) return false;
  const {data}=await NV.sb.auth.getSession(); const id=data.session&&data.session.user&&data.session.user.id;
  if(id===NV.uid) return false;
  NV.pronto=false; clearInterval(NV.timer); clearTimeout(NV.envio); fecharModal();
  telaAcesso(`<h2>Outra conta entrou neste navegador</h2><div class="small" style="margin:8px 0 16px">Esta janela estava com <b>${esc(NV.eu.email||'')}</b> e foi parada para não gravar em nome de outra pessoa. O que ainda não tinha ido para o banco não foi salvo.<br><br>Para usar duas contas ao mesmo tempo, abra a segunda em uma <b>janela anônima</b> ou em outro navegador.</div><button class="btn pri" onclick="location.reload()">Recarregar</button>`);
  return true;
}
async function sincronizar(){
  if(!NV.pronto) return;
  if(NV.enviando){ NV.denovo=true; return; }   // mudou durante um envio: manda de novo quando ele acabar
  clearTimeout(NV.envio); NV.enviando=true;
  try{
    if(await contaTrocada()) return;
    const atual=linhasDe(S); const lote=[];
    atual.forEach((l,k)=>{ const cj=canon(l.d); if(NV.srv.has(k) && canon(NV.srv.get(k))===cj) return; if(NV.recusa[k]===cj) return; lote.push({...l, cj, k}); });
    NV.srv.forEach((d,k)=>{ if(!atual.has(k) && NV.recusa[k]!=='apagar'){ const [c,i]=k.split('\u0001'); lote.push({c,i,a:true,k,cj:'apagar'}); } });
    if(!lote.length){ NV.pendente=false; marcaEstado('ok'); return; }
    marcaEstado('enviando');
    const res=await rpc('orq_gravar', {lote: lote.map(({c,i,d,a})=>a?{c,i,a:true}:{c,i,d})});
    const rec=new Set((res.recusados||[]).map(x=>chaveL(x.c,x.i)));
    lote.forEach(l=>{ if(rec.has(l.k)) NV.recusa[l.k]=l.cj; else if(l.a) NV.srv.delete(l.k); else { NV.srv.set(l.k, JSON.parse(l.cj)); delete NV.recusa[l.k]; } });
    NV.ultimoEnvio=Date.now(); NV.pendente=false; marcaEstado('ok');
    if(rec.size){ // o banco não aceitou: volta ao que está lá e avisa
      const r=await puxar(true); const {st}=montarEstado(r.linhas); const v=S.me; S=st; S.me=v; render();
      toast(`<div>▲</div><div><b>${rec.size} alteração${rec.size>1?'ões não foram salvas':' não foi salva'}</b><br>O banco não permite essa alteração para a conta ${esc(NV.eu.email||'')}. A tela voltou ao que está gravado.</div>`, 10000); }
  }catch(e){ marcaEstado('erro', e.message); NV.envio=setTimeout(sincronizar, 8000); }
  finally{ NV.enviando=false; if(NV.denovo){ NV.denovo=false; agendarEnvio(); } }
}
function agendarEnvio(){ clearTimeout(NV.envio); NV.envio=setTimeout(sincronizar, 700); }
async function buscarNovidades(){
  if(!NV.pronto || NV.enviando || document.hidden) return;
  if(document.getElementById('layer').innerHTML.trim()) return;      // não mexe por baixo de uma janela aberta
  if(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  try{
    await sincronizar(); if(!NV.pronto) return;
    const r=await puxar(false); let mudou=false;
    r.linhas.forEach(l=>{ const k=chaveL(l.c,l.i); const d=(l.v&&!l.a)?(l.c==='mensal_resp'||l.c==='inter_u'?semId(l.d):l.d):null;
      const antes=NV.srv.get(k); if(d==null && antes===undefined) return; if(d!=null && antes!==undefined && canon(antes)===canon(d)) return;
      if(d==null) NV.srv.delete(k); else NV.srv.set(k,d); delete NV.recusa[k];
      aplicarLinha(S, l.c, l.i, d==null?null:structuredClone(d)); mudou=true; });
    if(mudou){ if(r.linhas.some(l=>l.c==='inter_u')) remontarInter(S); render(); }
    marcaEstado('ok');
  }catch(e){ marcaEstado('erro', e.message); }
}
function marcaEstado(e, msg){ NV.estado=e; NV.msg=msg||''; const el=document.getElementById('nvsel'); if(el) el.outerHTML=seloNuvem(); }
function seloNuvem(){ const t={ok:['●','salvo no banco central','ok'], enviando:['◌','enviando…','env'], erro:['▲','falha ao salvar: tentando de novo','err']}[NV.estado]||['●','',''];
  return `<span id="nvsel" class="nvsel ${t[2]}" title="${esc(t[1]+(NV.msg?' — '+NV.msg:''))}">${t[0]}</span>`; }

/* save() do protótipo grava no localStorage; no modo real agenda o envio ao banco */
if(MODO_REAL){
  save = function(){ if(!NV.pronto) return;
    try{ localStorage.setItem('orchestra_real_local_'+S.me, JSON.stringify(Object.fromEntries(LOCAL_SO.map(k=>[k,S[k]])))); }catch(e){}
    NV.pendente=true; agendarEnvio(); };
  // ao fechar uma janela, busca o que mudou enquanto ela estava aberta
  const fecharModal0=fecharModal;
  fecharModal=function(){ fecharModal0(); if(NV.pronto) setTimeout(buscarNovidades,400); };
}

/* ---------- telas de acesso ---------- */
function telaAcesso(html){
  let el=document.getElementById('acesso'); if(!el){ el=document.createElement('div'); el.id='acesso'; document.body.appendChild(el); }
  document.querySelector('.app').style.display='none';
  el.innerHTML=`<div class="acx"><div class="acbox"><div class="aclogo">${LOGO_COR.replace('<img ','<img style="height:56px;width:auto" ')}</div>${html}</div>
    <div class="tiny acrod">Plataforma da rede Orchestra · <a href="?demo=1">ver a demonstração</a></div></div>`;
  const f=el.querySelector('input'); if(f) setTimeout(()=>f.focus(),50);
}
function fecharAcesso(){ const el=document.getElementById('acesso'); if(el) el.remove(); document.querySelector('.app').style.display=''; }
function telaLogin(msg, erro){
  telaAcesso(`<h2>Entrar</h2>
    ${msg?`<div class="note small ${erro?'':'teal'}" style="margin-bottom:12px;${erro?'color:var(--red)':''}">${msg}</div>`:''}
    <form onsubmit="event.preventDefault();entrar()">
      <label class="fl">E-mail</label><input class="inp" id="lg_e" type="email" autocomplete="username" required value="${esc(localStorage.getItem('orchestra_ultimo_email')||'')}">
      <label class="fl" style="margin-top:10px">Senha</label><input class="inp" id="lg_s" type="password" autocomplete="current-password" required>
      <button class="btn pri" style="width:100%;margin-top:14px" id="lg_b">Entrar</button></form>
    <div style="text-align:center;margin-top:12px"><a href="#" class="small" onclick="telaEsqueci();return false">Esqueci a senha / primeiro acesso</a></div>
    <div class="tiny muted" style="margin-top:14px">O acesso é por convite da coordenação. Recebeu o convite? Use o link do e-mail para criar a sua senha.</div>`);
}
function telaEsqueci(){
  telaAcesso(`<h2>Criar ou redefinir a senha</h2>
    <div class="small muted" style="margin-bottom:12px">Enviamos um link para o seu e-mail. Ele vale por 24 horas.</div>
    <form onsubmit="event.preventDefault();pedirLink()"><label class="fl">E-mail</label><input class="inp" id="lg_e" type="email" required value="${esc(localStorage.getItem('orchestra_ultimo_email')||'')}">
    <button class="btn pri" style="width:100%;margin-top:14px" id="lg_b">Enviar o link</button></form>
    <div style="text-align:center;margin-top:12px"><a href="#" class="small" onclick="telaLogin();return false">Voltar</a></div>`);
}
function telaNovaSenha(){
  telaAcesso(`<h2>Crie a sua senha</h2><div class="small muted" style="margin-bottom:12px">Pelo menos 8 caracteres. É com ela e o seu e-mail que você entra daqui em diante.</div>
    <form onsubmit="event.preventDefault();gravarSenha()"><label class="fl">Nova senha</label><input class="inp" id="lg_s" type="password" autocomplete="new-password" minlength="8" required>
    <label class="fl" style="margin-top:10px">Repita a senha</label><input class="inp" id="lg_s2" type="password" autocomplete="new-password" minlength="8" required>
    <button class="btn pri" style="width:100%;margin-top:14px" id="lg_b">Salvar e entrar</button></form>`);
}
const ocupado = (sim, txt) => { const b=document.getElementById('lg_b'); if(b){ b.disabled=sim; if(txt) b.textContent=txt; } };
const msgErro = e => { const m=(e&&e.message)||String(e);
  if(/invalid login|invalid credentials/i.test(m)) return 'E-mail ou senha não conferem.';
  if(/rate limit/i.test(m)) return 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.';
  if(/email not confirmed/i.test(m)) return 'Este e-mail ainda não confirmou o convite. Use o link do e-mail.';
  if(/weak|at least/i.test(m)) return 'Senha fraca: use pelo menos 8 caracteres, misturando letras e números.';
  if(/fetch|network/i.test(m)) return 'Sem conexão com o banco. Confira a internet e tente de novo.';
  return esc(m); };
async function entrar(){ const e=val('lg_e').toLowerCase(), s=document.getElementById('lg_s').value; ocupado(true,'Entrando…');
  try{ localStorage.setItem('orchestra_ultimo_email', e); }catch(x){}
  const {error}=await NV.sb.auth.signInWithPassword({email:e, password:s});
  if(error){ ocupado(false,'Entrar'); return telaLogin(msgErro(error), true); }
  abrirSessao(); }
async function pedirLink(){ const e=val('lg_e').toLowerCase(); ocupado(true,'Enviando…');
  const {error}=await NV.sb.auth.resetPasswordForEmail(e, {redirectTo: location.origin+location.pathname+'?senha=1'});
  if(error) return telaLogin(msgErro(error), true);
  telaLogin(`Se <b>${esc(e)}</b> tiver acesso à Orchestra, o link chega em instantes. Confira também o spam.`); }
async function gravarSenha(){ const s=document.getElementById('lg_s').value, s2=document.getElementById('lg_s2').value;
  if(s!==s2) return toast('As duas senhas não são iguais.'); ocupado(true,'Salvando…');
  const {error}=await NV.sb.auth.updateUser({password:s});
  if(error){ ocupado(false,'Salvar e entrar'); return toast(msgErro(error)); }
  history.replaceState(null,'',location.pathname); abrirSessao(); }
async function sair(){ await sincronizar(); clearInterval(NV.timer); NV.pronto=false; await NV.sb.auth.signOut(); location.replace(location.pathname); }

/* ---------- abrir a plataforma ---------- */
async function abrirSessao(){
  telaAcesso(`<div style="text-align:center;padding:20px 0"><div class="small muted">Carregando a rede…</div></div>`);
  try{
    NV.eu=await rpc('orq_eu');
    const ses=await NV.sb.auth.getSession(); NV.uid=ses.data.session&&ses.data.session.user&&ses.data.session.user.id;
    if(!NV.eu || !NV.eu.nivel){ return telaAcesso(`<h2>Conta sem acesso</h2><div class="small" style="margin:8px 0 16px">A sua conta (${esc(NV.eu&&NV.eu.email||'')}) ainda não está ligada a um membro da rede, ou o acesso foi desativado. Fale com a coordenação da Orchestra.</div><button class="btn" onclick="sair()">Sair</button>`); }
    const r=await puxar(true); const {st, vazio}=montarEstado(r.linhas);
    S=st; NV.pronto=true; fecharAcesso();
    V.view=primeiraView(); normalizaTudo(); render(); if(!V.confirmar) setTimeout(()=>mostrarPendencias(true),600);
    if(vazio && NV.eu.nivel==='admin') toast('Base central criada: a rede começa vazia. Cadastre os membros em Expertises (Importar planilha) e convide cada pessoa.', 9000);
    sincronizar();
    clearInterval(NV.timer); NV.timer=setInterval(buscarNovidades, 25000);
    rpc('orq_visto').catch(()=>{});
    if(!NV.ouve){ NV.ouve=true; NV.sb.auth.onAuthStateChange(()=>{ setTimeout(()=>{ if(NV.pronto) contaTrocada(); },0); }); }
  }catch(e){ telaAcesso(`<h2>Não consegui abrir a rede</h2><div class="small" style="margin:8px 0 16px;color:var(--red)">${msgErro(e)}</div><button class="btn pri" onclick="abrirSessao()">Tentar de novo</button> <button class="btn" onclick="sair()">Sair</button>`); }
}
function carregarSdk(){ return new Promise((ok,erro)=>{ if(window.supabase) return ok(); const s=document.createElement('script'); s.src=NUVEM.sdk; s.onload=ok; s.onerror=()=>erro(new Error('não consegui carregar o acesso ao banco (sem internet?)')); document.head.appendChild(s); }); }
async function iniciarNuvem(){
  document.querySelector('.app').style.display='none';
  if(!NUVEM.chave) return telaAcesso(`<h2>Banco central em instalação</h2><div class="small" style="margin:8px 0">A plataforma com login está sendo ligada ao banco central. Enquanto isso, veja a <a href="?demo=1">demonstração</a>.</div>`);
  try{ await carregarSdk(); }catch(e){ return telaAcesso(`<h2>Sem conexão</h2><div class="small">${esc(e.message)}</div>`); }
  NV.sb=supabase.createClient(NUVEM.url, NUVEM.chave, {auth:{persistSession:true, detectSessionInUrl:true, flowType:'implicit'}});
  const veioDeLink = /type=(invite|recovery|magiclink|signup)/.test(NV.hashInicial) || /[?&]senha=1/.test(location.search);
  const erroLink = /error_description=([^&]+)/.exec(NV.hashInicial);
  if(erroLink){ history.replaceState(null,'',location.pathname); return telaLogin('O link expirou ou já foi usado. Peça um novo em "Esqueci a senha / primeiro acesso".', true); }
  const {data:{session}}=await NV.sb.auth.getSession();
  if(session && veioDeLink) return telaNovaSenha();
  if(session) return abrirSessao();
  telaLogin();
}
document.addEventListener('visibilitychange',()=>{ if(MODO_REAL && NV.pronto){ if(document.hidden) sincronizar(); else buscarNovidades(); } });
window.addEventListener('focus',()=>{ if(MODO_REAL && NV.pronto) buscarNovidades(); });
window.addEventListener('beforeunload',e=>{ if(MODO_REAL && NV.pronto && (NV.pendente||NV.enviando||NV.estado==='enviando')){ e.preventDefault(); e.returnValue=''; } });

/* ---------- conta (topo) ---------- */
function chipConta(){
  return `<div class="who conta" title="Sua conta">${avU(S.me,'')}<button class="contabtn" onclick="menuConta()">${esc((eu()||{}).nome||'')}<span class="tiny muted"> · ${NIVEIS[nivel()].nome}</span> ▾</button>${seloNuvem()}</div>`;
}
function menuConta(){
  modal('Sua conta', `<div class="small"><b>${esc(eu().nome)}</b>${meuMembro()?' · '+esc(membro(meuMembro()).empresa):''}<div class="muted">${esc(NV.eu.email||'')} · ${NIVEIS[nivel()].nome}</div></div>
    <div class="note small ${NV.estado==='erro'?'':'teal'}" style="margin-top:12px">${NV.estado==='erro'?'Falha ao salvar no banco central; o app tenta de novo sozinho. '+esc(NV.msg):'Tudo o que você faz é salvo no banco central da Orchestra e aparece para quem tem acesso.'}${NV.ultimoEnvio?` Último envio: ${new Date(NV.ultimoEnvio).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}.`:''}</div>`,
    `${nivel()==='admin'?`<button class="btn" onclick="contasAcessos()">Contas e acessos</button>`:''}<button class="btn" onclick="fecharModal();telaEsqueciLogado()">Trocar a senha</button><button class="btn pri" onclick="sair()">Sair</button>`);
}
function telaEsqueciLogado(){ modal('Trocar a senha', `<label class="fl">Nova senha (mín. 8)</label><input class="inp" id="ts_1" type="password" minlength="8"><label class="fl" style="margin-top:8px">Repita</label><input class="inp" id="ts_2" type="password">`,
  `<button class="btn" onclick="fecharModal()">Cancelar</button><button class="btn pri" onclick="trocarSenha()">Salvar</button>`); }
async function trocarSenha(){ const a=document.getElementById('ts_1').value, b=document.getElementById('ts_2').value; if(a.length<8) return toast('Use pelo menos 8 caracteres.'); if(a!==b) return toast('As senhas não são iguais.');
  const {error}=await NV.sb.auth.updateUser({password:a}); if(error) return toast(msgErro(error)); fecharModal(); toast('Senha trocada.'); }

/* ---------- contas e acessos (coordenação) ---------- */
const emailDe = u => (u.email || (u.membro && (membro(u.membro).contatos||[]).find(c=>c.nome===u.nome)?.email) || '').toLowerCase();
async function contasAcessos(){
  modal('Contas e acessos', '<div class="small muted">Carregando…</div>', '', 'wide');
  let a; try{ a=await rpc('orq_acessos'); }catch(e){ return modal('Contas e acessos', `<div class="small" style="color:var(--red)">${msgErro(e)}</div>`); }
  V.acessos=a; desenharAcessos();
}
function situacaoAcesso(u){ const a=V.acessos||{perfis:[],convites:[]};
  const p=a.perfis.find(x=>x.usuario===u.id); if(p) return p.ativo?{k:'ativo', t:p.ultimo?'entrou em '+dt(p.ultimo.slice(0,10)):'conta criada', email:p.email}:{k:'off', t:'acesso desativado', email:p.email};
  const c=a.convites.find(x=>x.usuario===u.id); if(c) return {k:'conv', t:'convidado em '+dt(c.em.slice(0,10)), email:c.email};
  return {k:'sem', t:'sem acesso'}; }
function desenharAcessos(){
  const us=[...S.usuarios].filter(u=>u.admin||!membro(u.membro).desligado).sort((a,b)=>(b.admin-a.admin)||membro(a.membro).empresa.localeCompare(membro(b.membro).empresa)||a.nome.localeCompare(b.nome));
  const sem=us.filter(u=>situacaoAcesso(u).k==='sem' && emailDe(u));
  const cls={ativo:'t-green',conv:'t-amber',off:'t-gray',sem:'t-red'};
  modal('Contas e acessos', `<div class="row wrap" style="gap:10px;margin-bottom:10px"><div class="grow small">Cada pessoa entra com o próprio e-mail e uma senha que ela cria pelo link do convite. O nível vem da empresa (associado, parceiro ou indicado).</div>
      <button class="btn sm" onclick="novaPessoa()">+ Pessoa</button>${sem.length?`<button class="btn pri sm" onclick="convidarTodos()">✉ Convidar ${sem.length} sem acesso</button>`:''}</div>
    <div class="tblwrap" style="max-height:420px;overflow:auto"><table class="tb"><thead><tr><th>Pessoa</th><th>Empresa</th><th>E-mail de acesso</th><th>Celular (WhatsApp)</th><th>Situação</th><th></th></tr></thead><tbody>
    ${us.map(u=>{ const s=situacaoAcesso(u); const em=s.email||emailDe(u);
      return `<tr><td class="small"><b>${esc(u.nome)}</b></td><td class="small">${u.admin?'Coordenação':esc(membro(u.membro).empresa)+' <span class="tiny muted">· '+NIVEIS[membro(u.membro).nivel].nome.toLowerCase()+'</span>'}</td>
        <td class="small">${s.k==='sem'||s.k==='conv'?`<input class="inp cmp" style="min-width:200px" value="${esc(em)}" onchange="S.usuarios.find(x=>x.id==='${u.id}').email=this.value.trim().toLowerCase();save()">`:esc(em)}</td>
        <td class="small"><input class="inp cmp" style="width:150px" value="${esc(u.fone||'')}" placeholder="(51) 99999-9999" onchange="S.usuarios.find(x=>x.id==='${u.id}').fone=this.value.trim();save()" title="Para as mensagens automáticas"></td>
        <td class="small"><span class="pill ${cls[s.k]}">${s.t}</span></td>
        <td class="small" style="white-space:nowrap">${u.id===S.me?'':s.k==='sem'?`<button class="btn sm" onclick="convidar('${u.id}')">✉ Convidar</button><button class="btn ghost sm" onclick="gerarLinkConvite('${u.id}')" title="Gera o link para você mandar pelo WhatsApp ou e-mail (não depende do envio de e-mail da plataforma)">🔗 Gerar link</button>`:s.k==='conv'?`<button class="btn ghost sm" onclick="convidar('${u.id}',true)">Reenviar</button><button class="btn ghost sm" onclick="gerarLinkConvite('${u.id}')">🔗 Gerar link</button>`:s.k==='ativo'?`<button class="btn ghost sm" onclick="gerarLinkConvite('${u.id}')" title="Gera um link para a pessoa criar uma senha nova">🔗 Link de nova senha</button><button class="btn ghost sm" onclick="ativarConta('${u.id}',false)">Desativar</button>`:`<button class="btn ghost sm" onclick="ativarConta('${u.id}',true)">Reativar</button>`}</td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="tiny muted" style="margin-top:8px">O convite chega por e-mail com um link (vale 24 h) para criar a senha. Uma empresa pode ter várias pessoas, cada uma com o próprio login: use "+ Pessoa". Empresa nova: cadastre em Expertises (Novo membro ou Importar planilha).</div>`,
    `<button class="btn" onclick="fecharModal()">Fechar</button>`, 'wide');
}
async function convidar(uidU, reenviar, silencioso){
  const u=S.usuarios.find(x=>x.id===uidU); const email=(situacaoAcesso(u).email||emailDe(u));
  if(!email){ if(!silencioso) toast(`Informe o e-mail de ${esc(u.nome)}.`); return false; }
  await sincronizar();
  const {data,error}=await NV.sb.functions.invoke('orq-convidar', {body:{usuario:u.id, email, nome:u.nome, reenviar:!!reenviar}});
  let msg=data&&data.erro; if(error&&!msg){ try{ msg=(await error.context.json()).erro; }catch(e){ msg=error.message; } }
  if(msg){ if(!silencioso) toast(`Convite para ${esc(u.nome)} não saiu: ${esc(msg)}<br>Use "🔗 Gerar link" e mande o link pelo WhatsApp ou e-mail.`, 10000); return false; }
  if(!silencioso){ toast(data.modo==='senha'?`${esc(u.nome)} recebeu o link para criar uma senha nova.`:`Convite enviado para <b>${esc(email)}</b>.`); await contasAcessos(); }
  return true;
}
async function convidarTodos(){ const l=S.usuarios.filter(u=>!u.admin&&situacaoAcesso(u).k==='sem'&&emailDe(u)); let ok=0;
  for(const u of l){ if(await convidar(u.id,false,true)) ok++; }
  toast(`${ok} de ${l.length} convites enviados.${ok<l.length?' Os que falharam continuam como "sem acesso"; tente de novo um a um para ver o motivo.':''}`, 8000); contasAcessos(); }
async function ativarConta(uidU, sim){ if(!sim && !confirm('Desativar o acesso desta pessoa? Ela deixa de entrar na plataforma até ser reativada.')) return;
  try{ await rpc('orq_ativar', {p_usuario:uidU, p_ativo:sim}); toast(sim?'Acesso reativado.':'Acesso desativado.'); contasAcessos(); }catch(e){ toast(msgErro(e)); } }

/* ---------- link de convite sem e-mail: a coordenação manda como quiser ---------- */
async function gerarLinkConvite(uidU){
  const u=S.usuarios.find(x=>x.id===uidU); const email=(situacaoAcesso(u).email||emailDe(u));
  if(!email) return toast(`Informe o e-mail de ${esc(u.nome)} na coluna "E-mail de acesso".`);
  await sincronizar();
  modal('Link de acesso', '<div class="small muted">Gerando o link…</div>');
  const {data,error}=await NV.sb.functions.invoke('orq-convidar', {body:{usuario:u.id, email, nome:u.nome, modo:'link'}});
  let msg=data&&data.erro; if(error&&!msg){ try{ msg=(await error.context.json()).erro; }catch(e){ msg=error.message; } }
  if(msg || !data || !data.link) return modal('Link de acesso', `<div class="small" style="color:var(--red)">Não consegui gerar o link: ${esc(msg||'resposta vazia')}</div>`, `<button class="btn" onclick="contasAcessos()">Voltar</button>`);
  const nome1=(u.nome||'').split(' ')[0];
  const texto = data.novo
    ? `Olá, ${nome1}! A coordenação da Orchestra liberou o seu acesso à plataforma da rede. Abra o link abaixo para criar a sua senha (vale por 24 horas e só pode ser usado uma vez):\n\n${data.link}\n\nDepois, é só entrar em https://orchestra-rede.vercel.app com o e-mail ${email} e a senha que você criou.`
    : `Olá, ${nome1}! Segue o link para criar uma senha nova na plataforma da Orchestra (vale por 24 horas e só pode ser usado uma vez):\n\n${data.link}\n\nDepois, entre em https://orchestra-rede.vercel.app com o e-mail ${email} e a nova senha.`;
  V.linkTexto=texto;
  const fone=String((membro(u.membro).contatos||[]).find(c=>c.nome===u.nome||(c.email||'').toLowerCase()===email)?.fone||'').replace(/\D/g,'');
  const wa = 'https://wa.me/'+(fone?(fone.length<=11?'55'+fone:fone):'')+'?text='+encodeURIComponent(texto);
  modal(`Link de acesso — ${esc(u.nome)}`, `<div class="small" style="margin-bottom:8px">${data.novo?'Convite':'Nova senha'} para <b>${esc(email)}</b>. Mande só para esta pessoa: quem abrir o link entra como ela.</div>
    <textarea class="inp" id="lk_txt" rows="9" style="font-size:12.5px">${esc(texto)}</textarea>
    <div class="tiny muted" style="margin-top:6px">O link vale 24 horas e é de uso único. Se expirar, gere outro aqui.</div>`,
    `<button class="btn" onclick="contasAcessos()">Voltar</button><button class="btn" onclick="copiarLink()">⧉ Copiar mensagem</button><a class="btn" href="mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('Seu acesso à plataforma Orchestra')}&body=${encodeURIComponent(texto)}">✉ Abrir no e-mail</a><a class="btn pri" href="${wa}" target="_blank" rel="noopener">💬 Mandar no WhatsApp</a>`, 'wide');
  V.acessos=null; try{ V.acessos=await rpc('orq_acessos'); }catch(e){}
}
async function copiarLink(){ const t=document.getElementById('lk_txt'); try{ await navigator.clipboard.writeText(t.value); toast('Mensagem copiada.'); }catch(e){ t.select(); document.execCommand('copy'); toast('Mensagem copiada.'); } }

/* ---------- mais de uma pessoa por empresa ---------- */
function novaPessoa(mid){
  const ms=membrosAtivos().sort((a,b)=>a.empresa.localeCompare(b.empresa));
  if(!ms.length) return toast('Cadastre a empresa primeiro em Expertises.');
  modal('Nova pessoa com acesso', `<div class="fgrid">
    <div class="full"><label class="fl">Empresa</label><select class="inp" id="np_m">${ms.map(m=>`<option value="${m.id}" ${m.id===mid?'selected':''}>${esc(m.empresa)} · ${NIVEIS[m.nivel].nome.toLowerCase()}</option>`).join('')}</select></div>
    <div><label class="fl">Nome</label><input class="inp" id="np_n"></div><div><label class="fl">Cargo</label><input class="inp" id="np_c"></div>
    <div><label class="fl">E-mail de acesso</label><input class="inp" id="np_e" type="email"></div><div><label class="fl">Telefone (WhatsApp)</label><input class="inp" id="np_f" placeholder="(51) 99999-0000"></div>
    <div class="full note teal small">A pessoa entra com o mesmo nível da empresa e vê o que a empresa vê. Ela também passa a constar nos contatos da empresa.</div></div>`,
    `<button class="btn" onclick="contasAcessos()">Voltar</button><button class="btn pri" onclick="salvarPessoa()">Incluir</button>`);
}
function salvarPessoa(){
  const mid=val('np_m'), nome=val('np_n'), email=val('np_e').toLowerCase(), cargo=val('np_c'), fone=val('np_f');
  if(!nome) return toast('Informe o nome.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast('Informe um e-mail válido: ele será o login da pessoa.');
  const dono=S.usuarios.find(u=>emailDe(u)===email || (V.acessos&&situacaoAcesso(u).email===email));
  if(dono) return toast(`Este e-mail já é o acesso de ${esc(dono.nome)}. Cada pessoa precisa de um e-mail próprio.`);
  const m=S.membros.find(x=>x.id===mid);
  S.usuarios.push({id:uid('u'), nome, membro:mid, email});
  m.contatos=(m.contatos||[]).filter(c=>c.nome&&c.nome!=='—'); m.contatos.push({nome, cargo, email, fone});
  save(); toast(`${esc(nome)} incluída(o) em ${esc(m.empresa)}. Agora é só convidar ou gerar o link.`); contasAcessos();
}
