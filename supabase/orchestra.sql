-- =====================================================================
-- ORCHESTRA — banco central (projeto Supabase próprio: nszbtgdqfwmepwpiffxx)
--
-- Modelo: o app guarda o estado em coleções (membros, clientes, ops…).
-- Cada elemento vira uma linha em orq_itens (colecao, id, dados jsonb).
-- Ninguém lê nem grava a tabela direto: tudo passa por duas funções
-- (orq_carregar e orq_gravar) que aplicam a MATRIZ DE ACESSO por nível
-- (a mesma da tela Configuração, guardada em obj/acesso).
--
-- Quem é quem: orq_perfis liga a conta (auth.users) ao usuário do app
-- (usuario_id = 'u…'), e o usuário aponta para o membro (empresa). O nível
-- vem do membro; o admin vem do perfil (nunca do que o app manda).
-- =====================================================================

create table if not exists public.orq_perfis (
  id          uuid primary key references auth.users(id) on delete cascade,
  usuario_id  text not null unique,
  email       text not null,
  admin       boolean not null default false,
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now(),
  ultimo_acesso timestamptz
);

-- convites pendentes: quando a conta nasce (convite aceito), o gatilho cria o perfil
create table if not exists public.orq_convites (
  email       text primary key,
  usuario_id  text not null,
  admin       boolean not null default false,
  convidado_em timestamptz not null default now(),
  por         uuid
);

create table if not exists public.orq_itens (
  colecao       text not null,
  id            text not null,
  dados         jsonb,
  apagado       boolean not null default false,
  atualizado_em timestamptz not null default clock_timestamp(),
  por           uuid,
  primary key (colecao, id)
);
create index if not exists orq_itens_atualizado on public.orq_itens (atualizado_em);

alter table public.orq_perfis  enable row level security;
alter table public.orq_convites enable row level security;
alter table public.orq_itens   enable row level security;
-- sem políticas: acesso direto fechado para anon/authenticated. Só as funções abaixo (security definer).
revoke all on public.orq_perfis, public.orq_convites, public.orq_itens from anon, authenticated;

-- ---------------------------------------------------------------------
-- contexto de quem chama
-- ---------------------------------------------------------------------
do $$ begin
  if not exists (select 1 from pg_type where typname = 'orq_x') then
    create type public.orq_x as (uid uuid, usuario text, membro text, nivel text, acesso jsonb);
  end if;
end $$;

create or replace function public.orq_ctx_de(uid uuid) returns public.orq_x
language plpgsql stable security definer set search_path = public as $$
declare p public.orq_perfis; usuario text; membro text; nivel text; acesso jsonb;
begin
  select * into p from public.orq_perfis where id = uid and ativo;
  if not found then return row(uid, null, null, null, '{}'::jsonb)::public.orq_x; end if;
  usuario := p.usuario_id;
  select i.dados->>'membro' into membro from public.orq_itens i where i.colecao='usuarios' and i.id=p.usuario_id and not i.apagado;
  if p.admin then nivel := 'admin';
  else
    select coalesce(i.dados->>'nivel','indicado') into nivel from public.orq_itens i where i.colecao='membros' and i.id=membro and not i.apagado;
    if nivel is null then nivel := 'indicado'; end if;
    -- membro desligado perde o acesso
    if exists(select 1 from public.orq_itens i where i.colecao='membros' and i.id=membro and (i.dados->>'desligado') is not null and i.dados->>'desligado' <> 'false') then nivel := null; end if;
  end if;
  select coalesce(i.dados->'v','{}'::jsonb) into acesso from public.orq_itens i where i.colecao='obj' and i.id='acesso';
  if acesso is null then acesso := '{}'::jsonb; end if;
  return row(uid, usuario, membro, nivel, acesso)::public.orq_x;
end $$;
revoke execute on function public.orq_ctx_de(uuid) from public, anon, authenticated;

create or replace function public.orq_ctx() returns public.orq_x
language sql stable security definer set search_path = public as $$
  select public.orq_ctx_de(auth.uid())
$$;

create or replace function public.orq_pode(a jsonb, nivel text, k text) returns boolean
language sql immutable as $$
  select nivel = 'admin' or coalesce((a->k->>nivel)::int, 0) = 1
$$;

-- a linha é "minha" (da minha empresa / de que participo)?
create or replace function public.orq_meu(colecao text, d jsonb, membro text, usuario text) returns boolean
language sql immutable as $$
  select case colecao
    when 'membros'     then d->>'id' = membro
    when 'usuarios'    then d->>'id' = usuario
    when 'clientes'    then d->>'membro' = membro
    when 'networking'  then d->>'dono' = membro
    when 'ops'         then d->>'autor' = membro or coalesce(d->'para','[]'::jsonb) ? membro
    when 'prosp'       then coalesce(d->'membros','[]'::jsonb) ? membro
    when 'projetos'    then coalesce(d->'membros','[]'::jsonb) @> jsonb_build_array(jsonb_build_object('m', membro))
    when 'campanhas'   then d->>'dono' = membro
    when 'eventos'     then d->>'dono' = membro
    when 'pecas'       then d->>'autor' = membro
    when 'sugestoes'   then d->>'membro' = membro or d->>'por' = usuario
    when 'importacoes' then d->>'membro' = membro or d->>'por' = usuario
    when 'news'        then d->>'autor' = usuario
    when 'mensal_resp' then split_part(d->>'_id', '|', 2) = membro
    when 'inter_u'     then d->>'_id' = usuario
    else false end
$$;

-- pode LER esta linha?
create or replace function public.orq_le(colecao text, id text, d jsonb, x public.orq_x) returns boolean
language plpgsql stable security definer set search_path = public as $$
begin
  if x.nivel is null then return false; end if;
  if x.nivel = 'admin' then return true; end if;
  if public.orq_meu(colecao, d, x.membro, x.usuario) then return true; end if;
  return case colecao
    when 'membros'     then true
    when 'usuarios'    then true
    when 'obj'         then true
    when 'inter_u'     then true
    when 'encontros'   then (d->>'tipo' <> 'pe' and not (d->>'tipo' = 'rg' and coalesce(d->>'publico','') = 'associados')) or public.orq_pode(x.acesso, x.nivel, 'r_pe')
    when 'news'        then coalesce(d->>'publico','') <> 'associados' or x.nivel = 'associado'
    when 'ops'         then public.orq_pode(x.acesso, x.nivel, 'r_oport')
    when 'clientes'    then public.orq_pode(x.acesso, x.nivel, 'clientes')
    when 'networking'  then public.orq_pode(x.acesso, x.nivel, 'networking')
    when 'prosp'       then public.orq_pode(x.acesso, x.nivel, 'prospeccao')
    when 'projetos'    then public.orq_pode(x.acesso, x.nivel, 'projetos')
    when 'nps'         then public.orq_pode(x.acesso, x.nivel, 'projetos') or exists(
                              select 1 from public.orq_itens p where p.colecao='projetos' and p.id = d->>'proj' and not p.apagado
                                and coalesce(p.dados->'membros','[]'::jsonb) @> jsonb_build_array(jsonb_build_object('m', x.membro)))
    when 'campanhas'   then public.orq_pode(x.acesso, x.nivel, 'campanhas')
    when 'pecas'       then public.orq_pode(x.acesso, x.nivel, 'campanhas')
    when 'eventos'     then public.orq_pode(x.acesso, x.nivel, 'eventos')
    when 'sugestoes'   then x.nivel = 'associado'
    when 'mensal_resp' then x.nivel = 'associado'
    else false end;  -- disparos, importacoes de outros: só admin
end $$;

-- campos que somem para quem não tem r_valores
create or replace function public.orq_filtra(colecao text, d jsonb, x public.orq_x) returns jsonb
language sql stable as $$
  select case when colecao in ('ops','projetos','prosp') and not public.orq_pode(x.acesso, x.nivel, 'r_valores')
              then d - 'valor' else d end
$$;

-- ---------------------------------------------------------------------
-- LEITURA: tudo o que mudou desde "desde" e que eu posso ver
-- ---------------------------------------------------------------------
create or replace function public.orq_carregar(desde timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare x public.orq_x; r jsonb;
begin
  x := public.orq_ctx();
  if x.nivel is null then raise exception 'sem acesso' using errcode = '42501'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'c', i.colecao, 'i', i.id, 'a', i.apagado,
           'd', case when i.apagado or not public.orq_le(i.colecao, i.id, i.dados, x) then null else public.orq_filtra(i.colecao, i.dados, x) end,
           -- linha que existe mas não posso ver vai como "apagada" (sai do meu estado se eu tinha)
           'v', (not i.apagado) and public.orq_le(i.colecao, i.id, i.dados, x))), '[]'::jsonb)
    into r
    from public.orq_itens i
   where desde is null or i.atualizado_em > desde - interval '3 seconds';
  return jsonb_build_object('linhas', r, 'agora', clock_timestamp(),
    'eu', jsonb_build_object('usuario', x.usuario, 'membro', x.membro, 'nivel', x.nivel));
end $$;

-- confirmação por pessoa (rsvpP) → por empresa (rsvp) e confirmados: a empresa "vai" se alguém dela vai
create or replace function public.orq_rsvp_empresa(rp jsonb) returns jsonb
language sql stable security definer set search_path = public as $$
  with p as (
    select u.dados->>'membro' m, r.value v from jsonb_each(coalesce(rp,'{}'::jsonb)) r
      join public.orq_itens u on u.colecao='usuarios' and u.id = r.key and not u.apagado
     where u.dados->>'membro' is not null and jsonb_typeof(r.value) = 'object'),
  e as (select distinct on (m) m, v from p order by m, (v->>'r' = 'vou') desc, v->>'em' desc nulls last)
  select jsonb_build_object('rsvp', coalesce((select jsonb_object_agg(m, v) from e), '{}'::jsonb),
                            'confirmados', coalesce((select jsonb_agg(m) from e where v->>'r' = 'vou'), '[]'::jsonb))
$$;
revoke execute on function public.orq_rsvp_empresa(jsonb) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- GRAVAÇÃO: lote [{c, i, d, a}] — cada item é aceito ou recusado
-- ---------------------------------------------------------------------
create or replace function public.orq_gravar(lote jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  x public.orq_x; it jsonb; c text; i text; d jsonb; apaga boolean;
  velho public.orq_itens; tem boolean; ok boolean; meu boolean; novo jsonb;
  aceitos jsonb := '[]'::jsonb; recusados jsonb := '[]'::jsonb;
begin
  x := public.orq_ctx();
  if x.nivel is null then raise exception 'sem acesso' using errcode = '42501'; end if;
  for it in select * from jsonb_array_elements(lote) loop
    c := it->>'c'; i := it->>'i'; d := it->'d'; apaga := coalesce((it->>'a')::boolean, false);
    if c in ('mensal_resp','inter_u') and d is not null then d := d || jsonb_build_object('_id', i); end if;
    select * into velho from public.orq_itens where colecao=c and id=i;
    tem := found and not velho.apagado;
    ok := false;

    if x.nivel = 'admin' then
      ok := true;
    elsif c = 'disparos' then
      ok := not tem and not apaga;   -- registro do envio simulado: qualquer um cria, só a coordenação lê
    elsif c = 'importacoes' then
      ok := coalesce(d->>'alvo', velho.dados->>'alvo', '') <> 'membros' and public.orq_meu(c, coalesce(d, velho.dados), x.membro, x.usuario);
    elsif c = 'obj' then
      ok := i in ('mensal','migr','paaSync') or (i = 'estrutura' and x.nivel = 'associado');
    elsif c = 'usuarios' then
      -- só o próprio nome; membro e admin não mudam
      ok := tem and i = x.usuario and not apaga;
      if ok then d := velho.dados || jsonb_build_object('nome', d->'nome'); end if;
    elsif c = 'membros' then
      -- a própria empresa edita o perfil; nível e desligamento ficam com a coordenação
      ok := tem and i = x.membro and not apaga;
      if ok then d := d || jsonb_build_object('nivel', velho.dados->'nivel', 'id', velho.dados->'id');
                 if velho.dados ? 'desligado' then d := d || jsonb_build_object('desligado', velho.dados->'desligado'); end if; end if;
    elsif c in ('inter_u','mensal_resp') then
      ok := public.orq_meu(c, coalesce(d, velho.dados), x.membro, x.usuario);
    elsif c = 'encontros' and tem and not apaga and x.nivel = 'associado' then
      -- associado mexe no conteúdo do encontro, mas data, horário e local são da coordenação (uma aba velha não desfaz a troca)
      ok := public.orq_le(c, i, velho.dados, x);
      if ok then d := d || jsonb_strip_nulls(jsonb_build_object('data', velho.dados->'data', 'dataFim', velho.dados->'dataFim', 'horario', velho.dados->'horario', 'local', velho.dados->'local', 'cidade', velho.dados->'cidade', 'modo', velho.dados->'modo', 'titulo', velho.dados->'titulo', 'tipo', velho.dados->'tipo', 'padrao', velho.dados->'padrao', 'publico', velho.dados->'publico')); end if;
    elsif c = 'encontros' and tem and apaga and x.nivel = 'associado' then
      ok := false;
    elsif c = 'encontros' and tem and not apaga and x.nivel <> 'associado' then
      -- quem não é associado só confirma presença
      ok := public.orq_le(c, i, velho.dados, x);
      if ok then d := velho.dados || case when d ? 'rsvpP' then jsonb_build_object('rsvpP', d->'rsvpP') else '{}'::jsonb end; end if;
    else
      meu := public.orq_meu(c, coalesce(d, velho.dados), x.membro, x.usuario)
             and (not tem or public.orq_meu(c, velho.dados, x.membro, x.usuario) or public.orq_le(c, i, velho.dados, x));
      if c = 'news' and not tem then
        ok := public.orq_pode(x.acesso, x.nivel, 'r_postar') or x.nivel = 'associado';
      elsif x.nivel = 'associado' then
        ok := (not tem or public.orq_le(c, i, velho.dados, x)) and c not in ('disparos');
      else
        ok := meu;
      end if;
      -- o lote não pode me fazer perder a leitura do que acabei de gravar (ex.: tirar a mim mesmo do projeto)
      if ok and not apaga and x.nivel <> 'associado' then ok := public.orq_le(c, i, d, x); end if;
    end if;

    -- valores escondidos de quem não tem r_valores são preservados
    if ok and not apaga and tem and c in ('ops','projetos','prosp') and not public.orq_pode(x.acesso, x.nivel, 'r_valores') and velho.dados ? 'valor' then
      d := d || jsonb_build_object('valor', velho.dados->'valor');
    end if;

    -- confirmação por pessoa: cada um muda só a própria; a da empresa é refeita aqui (aba antiga sem rsvpP não apaga nada)
    if ok and not apaga and c = 'encontros' and (tem or d ? 'rsvpP') and coalesce(d->>'tipo', velho.dados->>'tipo') in ('vi','hh','pe','rg') then
      declare rp jsonb := case when tem then coalesce(velho.dados->'rsvpP', '{}'::jsonb) else coalesce(d->'rsvpP', '{}'::jsonb) end; minha jsonb := d->'rsvpP'->x.usuario;
      begin
        if tem then
          if not (d ? 'rsvpP') then null;   -- não mexeu na confirmação: fica a que está
          elsif minha is not null and jsonb_typeof(minha) = 'object' then rp := (rp - x.usuario) || jsonb_build_object(x.usuario, minha);
          else rp := rp - x.usuario; end if;
        end if;
        d := d || jsonb_build_object('rsvpP', rp) || public.orq_rsvp_empresa(rp);
      end;
    end if;

    if ok then
      if apaga then
        update public.orq_itens set dados = null, apagado = true, atualizado_em = clock_timestamp(), por = x.uid where colecao=c and id=i;
      else
        insert into public.orq_itens (colecao, id, dados, apagado, atualizado_em, por) values (c, i, d, false, clock_timestamp(), x.uid)
        on conflict (colecao, id) do update set dados = excluded.dados, apagado = false, atualizado_em = excluded.atualizado_em, por = excluded.por;
      end if;
      aceitos := aceitos || jsonb_build_array(jsonb_build_object('c', c, 'i', i));
    else
      recusados := recusados || jsonb_build_array(jsonb_build_object('c', c, 'i', i));
    end if;
  end loop;
  update public.orq_perfis set ultimo_acesso = now() where id = x.uid;
  return jsonb_build_object('aceitos', aceitos, 'recusados', recusados, 'agora', clock_timestamp());
end $$;

-- ---------------------------------------------------------------------
-- contas: quem já tem acesso (só admin) e quem sou eu
-- ---------------------------------------------------------------------
create or replace function public.orq_eu() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare x public.orq_x;
begin
  x := public.orq_ctx();
  return jsonb_build_object('usuario', x.usuario, 'membro', x.membro, 'nivel', x.nivel,
    'email', (select email from public.orq_perfis where id = auth.uid()));
end $$;

create or replace function public.orq_acessos() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare x public.orq_x;
begin
  x := public.orq_ctx();
  if x.nivel is distinct from 'admin' then raise exception 'só a coordenação' using errcode = '42501'; end if;
  return jsonb_build_object(
    'perfis', (select coalesce(jsonb_agg(jsonb_build_object('usuario', usuario_id, 'email', email, 'admin', admin, 'ativo', ativo, 'ultimo', ultimo_acesso)), '[]'::jsonb) from public.orq_perfis),
    'convites', (select coalesce(jsonb_agg(jsonb_build_object('usuario', usuario_id, 'email', email, 'em', convidado_em)), '[]'::jsonb) from public.orq_convites));
end $$;

-- desativar / reativar o acesso de alguém (só admin)
create or replace function public.orq_ativar(p_usuario text, p_ativo boolean) returns void
language plpgsql security definer set search_path = public as $$
declare x public.orq_x;
begin
  x := public.orq_ctx();
  if x.nivel is distinct from 'admin' then raise exception 'só a coordenação' using errcode = '42501'; end if;
  if p_usuario = x.usuario and not p_ativo then raise exception 'não dá para desativar a própria conta'; end if;
  update public.orq_perfis set ativo = p_ativo where usuario_id = p_usuario;
end $$;

-- conta nova (convite aceito ou criada no painel) → perfil, se havia convite para o e-mail
create or replace function public.orq_nova_conta() returns trigger
language plpgsql security definer set search_path = public as $$
declare cv public.orq_convites;
begin
  select * into cv from public.orq_convites where lower(email) = lower(new.email);
  if found then
    insert into public.orq_perfis (id, usuario_id, email, admin) values (new.id, cv.usuario_id, lower(new.email), cv.admin)
    on conflict (id) do update set usuario_id = excluded.usuario_id, email = excluded.email;
    delete from public.orq_convites where email = cv.email;
  end if;
  return new;
end $$;
drop trigger if exists orq_nova_conta on auth.users;
create trigger orq_nova_conta after insert on auth.users for each row execute function public.orq_nova_conta();

-- último acesso de verdade: marca ao abrir a plataforma, não só ao gravar
create or replace function public.orq_visto() returns void
language sql security definer set search_path = public as $$
  update public.orq_perfis set ultimo_acesso = now() where id = auth.uid() and ativo;
$$;
revoke execute on function public.orq_visto() from public, anon;
grant execute on function public.orq_visto() to authenticated;

-- ---------------------------------------------------------------------
-- agenda pessoal: link próprio de cada usuário para assinar o calendário
-- ---------------------------------------------------------------------
create table if not exists public.orq_agenda_links (
  id        uuid primary key references public.orq_perfis(id) on delete cascade,
  token     text not null unique,
  criado_em timestamptz not null default now()
);
alter table public.orq_agenda_links enable row level security;
revoke all on public.orq_agenda_links from anon, authenticated;

create or replace function public.orq_agenda_token(renovar boolean default false) returns text
language plpgsql security definer set search_path = public as $$
declare x public.orq_x; t text;
begin
  x := public.orq_ctx();
  if x.nivel is null then raise exception 'sem acesso' using errcode = '42501'; end if;
  if not renovar then
    select token into t from public.orq_agenda_links where id = x.uid;
    if t is not null then return t; end if;
  end if;
  t := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.orq_agenda_links (id, token) values (x.uid, t)
  on conflict (id) do update set token = excluded.token, criado_em = now();
  return t;
end $$;
revoke execute on function public.orq_agenda_token(boolean) from public, anon;
grant execute on function public.orq_agenda_token(boolean) to authenticated;

-- o que o link entrega: só o necessário para o calendário, com as regras de leitura daquele usuário.
-- null = link inexistente ou conta sem acesso. Compromissos de prospecção: só os de que a pessoa participa.
create or replace function public.orq_agenda_feed(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare u uuid; x public.orq_x; desde text := to_char(current_date - 90, 'YYYY-MM-DD'); r jsonb;
begin
  select id into u from public.orq_agenda_links where token = p_token;
  if u is null then return null; end if;
  x := public.orq_ctx_de(u);
  if x.nivel is null then return null; end if;
  select coalesce(jsonb_agg(v), '[]'::jsonb) into r from (
    select jsonb_build_object('id', 'e-'||i.id, 'tipo', i.dados->>'tipo', 'data', i.dados->>'data', 'dataFim', i.dados->>'dataFim',
             'titulo', i.dados->>'titulo', 'horario', i.dados->>'horario', 'local', i.dados->>'local', 'cidade', i.dados->>'cidade',
             'link', case when i.dados->>'link' ~ '^https://\S+$' then i.dados->>'link' end) v
      from public.orq_itens i
     where i.colecao = 'encontros' and not i.apagado and coalesce(i.dados->>'dataFim', i.dados->>'data') >= desde
       and public.orq_le(i.colecao, i.id, i.dados, x)
    union all
    select jsonb_build_object('id', 'ev-'||i.id, 'tipo', 'ev', 'data', i.dados->>'data', 'titulo', i.dados->>'nome', 'local', i.dados->>'local')
      from public.orq_itens i
     where i.colecao = 'eventos' and not i.apagado and i.dados->>'data' >= desde
       and public.orq_le(i.colecao, i.id, i.dados, x)
    union all
    select jsonb_build_object('id', 'pr-'||i.id, 'tipo', 'pr', 'data', i.dados#>>'{agenda,data}',
             'titulo', concat_ws(' — ', i.dados->>'empresa', i.dados#>>'{agenda,oque}'), 'hora', i.dados#>>'{agenda,hora}')
      from public.orq_itens i
     where i.colecao = 'prosp' and not i.apagado and i.dados ? 'agenda' and i.dados->'agenda' <> 'null'::jsonb
       and i.dados#>>'{agenda,data}' >= desde and coalesce(i.dados->>'etapa', '') not in ('fechada', 'perdida')
       and coalesce(i.dados->'membros', '[]'::jsonb) ? x.membro
  ) q;
  return r;
end $$;
revoke execute on function public.orq_agenda_feed(text) from public;
grant execute on function public.orq_agenda_feed(text) to anon, authenticated;

grant execute on function public.orq_carregar(timestamptz), public.orq_gravar(jsonb), public.orq_eu(), public.orq_acessos(), public.orq_ativar(text, boolean) to authenticated;
revoke execute on function public.orq_carregar(timestamptz), public.orq_gravar(jsonb), public.orq_eu(), public.orq_acessos(), public.orq_ativar(text, boolean) from anon;

-- ---------------------------------------------------------------------
-- primeira coordenação: a conta de jorge@qualitin.com vira admin (usuário u0)
-- ---------------------------------------------------------------------
insert into public.orq_convites (email, usuario_id, admin) values ('jorge@qualitin.com', 'u0', true)
on conflict (email) do nothing;
-- se a conta já existir quando este script rodar, liga agora
insert into public.orq_perfis (id, usuario_id, email, admin)
select u.id, 'u0', lower(u.email), true from auth.users u where lower(u.email) = 'jorge@qualitin.com'
on conflict (id) do nothing;
delete from public.orq_convites c where exists (select 1 from public.orq_perfis p where p.email = c.email);

-- funções: ninguém de fora (anon/public) executa; logado só as de uso do app
revoke execute on all functions in schema public from public, anon;
grant execute on function public.orq_carregar(timestamptz), public.orq_gravar(jsonb), public.orq_eu(), public.orq_acessos(), public.orq_ativar(text, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- MENSAGENS AUTOMÁTICAS (WhatsApp). Configuração em obj/mensagens (tela
-- Administração → Mensagens automáticas). O banco não tem agendador: o robô
-- de WhatsApp (carteiro-orchestra, no Mac do Jorge) chama orq_msg_pegar a
-- cada minuto com o código do carteiro; a função gera o que está devido,
-- guarda em orq_wa_envios (a chave impede repetir) e devolve a fila.
-- ---------------------------------------------------------------------
create table if not exists public.orq_wa_envios (
  chave      text primary key,
  regra      text not null,
  usuario    text not null,
  fone       text not null,
  texto      text not null,
  criado_em  timestamptz not null default now(),
  status     text not null default 'fila',      -- fila · enviado · erro
  enviado_em timestamptz,
  erro       text
);
create table if not exists public.orq_segredos (nome text primary key, valor text not null);
alter table public.orq_wa_envios enable row level security;
alter table public.orq_segredos enable row level security;
revoke all on public.orq_wa_envios, public.orq_segredos from anon, authenticated;
insert into public.orq_segredos (nome, valor)
values ('carteiro', replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-',''))
on conflict (nome) do nothing;

create or replace function public.orq_msg_cfg() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select dados->'v' from public.orq_itens where colecao='obj' and id='mensagens' and not apagado), '{}'::jsonb)
$$;

-- texto com as variáveis trocadas
create or replace function public.orq_msg_texto(t text, v jsonb) returns text
language plpgsql immutable as $$
declare k text; r text := coalesce(t,'');
begin
  for k in select jsonb_object_keys(v) loop r := replace(r, '{'||k||'}', coalesce(v->>k,'')); end loop;
  return r;
end $$;

-- o que está devido agora (não grava nada)
create or replace function public.orq_msg_devidas(p_ignorar_hora boolean default false)
returns table(chave text, regra text, usuario text, nome text, empresa text, fone text, texto text)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  cfg jsonb := public.orq_msg_cfg();
  agora timestamp := now() at time zone 'America/Sao_Paulo';
  hoje date := agora::date; h numeric := extract(hour from agora) + extract(minute from agora)/60;
  link text := coalesce(cfg->>'link', 'https://orchestra-rede.vercel.app/?ir=confirmar');
  sem text[] := array['dom','seg','ter','qua','qui','sex','sáb'];
  rc jsonb := coalesce(cfg->'conf', '{}'); rr jsonb := coalesce(cfg->'ref', '{}');
  e record; p record; d int; ini numeric; m text[]; lista text; n int; sala text;
begin
  -- pessoas que podem receber: usuário (admin inclusive) de empresa ativa, com conta ativa e celular (o da conta; senão o do contato com o mesmo nome)
  create temp table if not exists _orq_pess (usuario text, nome text, membro text, nivel text, empresa text, fone text) on commit drop;
  truncate _orq_pess;
  insert into _orq_pess
  select u.id, u.dados->>'nome', mb.id, coalesce(mb.dados->>'nivel','indicado'), mb.dados->>'empresa',
         (select case when length(f) <= 11 then '55'||f else f end from (
            select regexp_replace(split_part(regexp_replace(coalesce(t,''),'[;,|]| e ','/','g'),'/',1),'\D','','g') f, o from (
              select u.dados->>'fone' t, 0 o
              union all
              select c->>'fone', 1 from jsonb_array_elements(coalesce(mb.dados->'contatos','[]')) c
               where split_part(lower(trim(c->>'nome')),' ',1) = split_part(lower(trim(u.dados->>'nome')),' ',1)
                 and regexp_replace(lower(trim(c->>'nome')),'^.* ','') = regexp_replace(lower(trim(u.dados->>'nome')),'^.* ','')) t0) z
           where length(f) >= 10 order by o limit 1)
    from public.orq_itens u
    join public.orq_itens mb on mb.colecao='membros' and mb.id = u.dados->>'membro' and not mb.apagado
         and coalesce(mb.dados->>'desligado','false') in ('false','')
    join public.orq_perfis pf on pf.usuario_id = u.id and pf.ativo
   where u.colecao='usuarios' and not u.apagado;   -- admins que são de uma empresa associada também recebem
  delete from _orq_pess where fone is null;

  -- 1 · confirmação de cada encontro, N dias antes (0 = no dia, antes de começar)
  if coalesce((rc->>'ativo')::boolean, false) and (p_ignorar_hora or h >= coalesce((rc->>'hora')::numeric, 9)) then
    for e in select i.id, i.dados from public.orq_itens i
              where i.colecao='encontros' and not i.apagado and i.dados->>'tipo' in ('vi','hh','pe','rg')
                and i.dados->>'tipo' in (select jsonb_array_elements_text(coalesce(rc->'tipos','["vi","hh","pe","rg"]')))
                and (i.dados->>'data') ~ '^\d{4}-\d{2}-\d{2}$'
                and ((i.dados->>'data')::date - hoje) in (select jsonb_array_elements_text(coalesce(rc->'dias','[2,0]'))::int) loop
      d := (e.dados->>'data')::date - hoje;
      m := regexp_match(coalesce(e.dados->>'horario',''), '(\d{1,2})h(\d{2})?');
      ini := case when m is null then null else m[1]::numeric + coalesce(m[2]::numeric,0)/60 end;
      if d = 0 and ini is not null and h >= ini and not p_ignorar_hora then continue; end if;   -- já começou
      -- link da reunião (fixo do padrão ou do encontro): vai em {reuniao}; se o texto não usa a variável, entra numa linha no fim
      sala := case when e.dados->>'link' ~ '^https://\S+$' then e.dados->>'link' end;
      for p in select * from _orq_pess x
                where not (coalesce(e.dados->'rsvpP','{}'::jsonb) ? x.usuario)
                  and (x.nivel = 'associado' or not (e.dados->>'tipo' = 'pe' or (e.dados->>'tipo' = 'rg' and coalesce(e.dados->>'publico','') = 'associados'))) loop
        chave := 'conf:'||e.id||':'||d||':'||p.usuario; regra := 'conf'; usuario := p.usuario; nome := p.nome; empresa := p.empresa; fone := p.fone;
        texto := public.orq_msg_texto(rc->>'texto', jsonb_build_object('nome', split_part(p.nome,' ',1), 'evento', e.dados->>'titulo',
                 'data', to_char((e.dados->>'data')::date,'DD/MM')||' ('||sem[extract(dow from (e.dados->>'data')::date)::int+1]||')',
                 'horario', coalesce(nullif(e.dados->>'horario',''),'horário a confirmar'),
                 'quando', case d when 0 then 'hoje' when 1 then 'amanhã' else 'em '||d||' dias' end,
                 'local', concat_ws(' · ', nullif(nullif(e.dados->>'local',''),'A definir'), nullif(nullif(nullif(e.dados->>'cidade',''),'Virtual'),'—')),
                 'link', link, 'reuniao', coalesce(sala,'')));
        if sala is not null and position('{reuniao}' in coalesce(rc->>'texto','')) = 0 then
          texto := texto || E'\n🎥 Link da reunião: ' || sala;
        end if;
        return next;
      end loop;
    end loop;
  end if;

  -- 2 · reforço semanal: os próximos N encontros que ainda esperam a resposta da pessoa
  if coalesce((rr->>'ativo')::boolean, false) and (p_ignorar_hora or (extract(isodow from hoje) = coalesce((rr->>'dia')::int, 1) and h >= coalesce((rr->>'hora')::numeric, 9))) then
    n := coalesce((rr->>'qtd')::int, 4);
    for p in select * from _orq_pess loop
      select string_agg('• '||to_char((x.dados->>'data')::date,'DD/MM')||' ('||sem[extract(dow from (x.dados->>'data')::date)::int+1]||') · '||(x.dados->>'titulo')
                        ||coalesce(' · '||nullif(x.dados->>'horario',''),'')
                        ||case when x.dados->>'link' ~ '^https://\S+$' then E'\n   🎥 '||(x.dados->>'link') else '' end, E'\n' order by x.dados->>'data')
        into lista
        from (select i.dados from public.orq_itens i
               where i.colecao='encontros' and not i.apagado and i.dados->>'tipo' in ('vi','hh','pe','rg')
                 and (i.dados->>'data') ~ '^\d{4}-\d{2}-\d{2}$' and (i.dados->>'data')::date >= hoje
                 and (p.nivel = 'associado' or not (i.dados->>'tipo' = 'pe' or (i.dados->>'tipo' = 'rg' and coalesce(i.dados->>'publico','') = 'associados')))
               order by i.dados->>'data' limit n) x
       where not (coalesce(x.dados->'rsvpP','{}'::jsonb) ? p.usuario);
      if lista is null then continue; end if;
      chave := 'ref:'||hoje||':'||p.usuario; regra := 'ref'; usuario := p.usuario; nome := p.nome; empresa := p.empresa; fone := p.fone;
      texto := public.orq_msg_texto(rr->>'texto', jsonb_build_object('nome', split_part(p.nome,' ',1), 'lista', lista, 'qtd', n, 'link', link));
      return next;
    end loop;
  end if;
end $$;
revoke execute on function public.orq_msg_devidas(boolean) from public, anon, authenticated;

-- o robô: gera o que está devido (só com a régua ligada) e devolve a fila
create or replace function public.orq_msg_pegar(p_codigo text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if p_codigo is null or not exists(select 1 from public.orq_segredos where nome='carteiro' and valor=p_codigo) then
    raise exception 'código inválido' using errcode = '42501';
  end if;
  if coalesce((public.orq_msg_cfg()->>'ligado')::boolean, false) then
    insert into public.orq_wa_envios (chave, regra, usuario, fone, texto)
    select d.chave, d.regra, d.usuario, d.fone, d.texto from public.orq_msg_devidas(false) d
    on conflict (chave) do nothing;
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('chave', chave, 'fone', fone, 'texto', texto) order by criado_em), '[]'::jsonb) into r
    from (select * from public.orq_wa_envios where status='fila' order by criado_em limit 20) f;
  return r;
end $$;

create or replace function public.orq_msg_marcar(p_codigo text, p_chave text, p_ok boolean, p_erro text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_codigo is null or not exists(select 1 from public.orq_segredos where nome='carteiro' and valor=p_codigo) then
    raise exception 'código inválido' using errcode = '42501';
  end if;
  update public.orq_wa_envios set status = case when p_ok then 'enviado' else 'erro' end,
         enviado_em = case when p_ok then now() end, erro = left(p_erro, 500)
   where chave = p_chave;
end $$;
revoke execute on function public.orq_msg_pegar(text), public.orq_msg_marcar(text, text, boolean, text) from public;
grant execute on function public.orq_msg_pegar(text), public.orq_msg_marcar(text, text, boolean, text) to anon, authenticated;

-- tela do admin: prévia (quem receberia) e histórico
create or replace function public.orq_msg_painel() returns jsonb
language plpgsql security definer set search_path = public as $$
declare x public.orq_x := public.orq_ctx();
begin
  if x.nivel is distinct from 'admin' then raise exception 'só a coordenação' using errcode = '42501'; end if;
  return jsonb_build_object(
    'agora', (select coalesce(jsonb_agg(to_jsonb(d) - 'fone' || jsonb_build_object('ja', exists(select 1 from public.orq_wa_envios w where w.chave=d.chave))), '[]') from public.orq_msg_devidas(false) d),
    'exemplo', (select coalesce(jsonb_agg(to_jsonb(d) - 'fone'), '[]') from (select * from public.orq_msg_devidas(true) limit 6) d),
    'historico', (select coalesce(jsonb_agg(jsonb_build_object('chave',w.chave,'regra',w.regra,'usuario',w.usuario,'status',w.status,'criado_em',w.criado_em,'enviado_em',w.enviado_em,'erro',w.erro,'texto',w.texto) order by w.criado_em desc), '[]')
                    from (select * from public.orq_wa_envios order by criado_em desc limit 60) w),
    'robo', (select max(enviado_em) from public.orq_wa_envios));
end $$;
revoke execute on function public.orq_msg_painel() from public, anon;
grant execute on function public.orq_msg_painel() to authenticated;

-- ---------------------------------------------------------------------
-- MIGRAÇÃO (uma vez): confirmação por empresa → por pessoa. A resposta antiga
-- fica com o contato principal (usuário com o nome do 1º contato), senão com o
-- 1º usuário não admin. Só mexe em encontro que ainda não tem rsvpP.
-- ---------------------------------------------------------------------
do $$
declare e record; rp jsonb; k text; v jsonb; u text;
  sem_acento text := 'áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ'; base text := 'aaaaaeeeeiiiiooooouuuucAAAAAEEEEIIIIOOOOOUUUUC';
begin
  for e in select id, dados from public.orq_itens where colecao='encontros' and not apagado and dados->>'tipo' in ('vi','hh','pe','rg') and not (dados ? 'rsvpP') loop
    rp := '{}';
    for k, v in select * from jsonb_each(coalesce(e.dados->'rsvp','{}')) loop
      select us.id into u from public.orq_itens us
        left join public.orq_itens mb on mb.colecao='membros' and mb.id = k
       where us.colecao='usuarios' and not us.apagado and us.dados->>'membro' = k
       order by (select count(*) from (select regexp_split_to_array(lower(translate(trim(us.dados->>'nome'), sem_acento, base)),'\s+') a,
                                             regexp_split_to_array(lower(translate(trim(mb.dados->'contatos'->0->>'nome'), sem_acento, base)),'\s+') b) w
                  where a[1] = b[1] and a[array_length(a,1)] = b[array_length(b,1)]) desc,
                coalesce(us.dados->>'admin','false') = 'true', us.id
       limit 1;
      if u is not null then rp := rp || jsonb_build_object(u, v); end if;
    end loop;
    update public.orq_itens set dados = dados || jsonb_build_object('rsvpP', rp) || public.orq_rsvp_empresa(rp), atualizado_em = clock_timestamp()
     where colecao='encontros' and id = e.id;
  end loop;
end $$;
