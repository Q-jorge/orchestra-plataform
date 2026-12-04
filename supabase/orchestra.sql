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
      if ok then d := velho.dados || jsonb_build_object('rsvp', d->'rsvp', 'confirmados', d->'confirmados'); end if;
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
             'titulo', i.dados->>'titulo', 'horario', i.dados->>'horario', 'local', i.dados->>'local', 'cidade', i.dados->>'cidade') v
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
