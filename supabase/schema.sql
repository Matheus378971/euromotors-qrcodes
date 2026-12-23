-- QR Codes dinâmicos, Euro Motors — schema do Supabase.
-- Rode este arquivo UMA vez no SQL Editor do Supabase (pode rodar de novo sem estragar nada).
-- Contas de usuário NÃO são criadas aqui: crie-as em Authentication > Users e
-- desligue o cadastro aberto (Authentication > Sign In / Providers > "Allow new users to sign up").

create table if not exists adesivos (
  id            uuid primary key default gen_random_uuid(),
  unidade       text not null check (unidade in ('jundiai','riopreto')),
  modelo        text not null,
  slug          text not null,
  destino       text not null,
  ativo         boolean not null default true,
  criado_por    uuid default auth.uid() references auth.users(id) on delete set null,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (unidade, slug)
);

-- Página que os códigos colados no Alpes.one abrem hoje: vazia até a primeira publicação; igual a `destino` = no ar.
alter table adesivos add column if not exists destino_publicado text;

create table if not exists historico_destinos (
  id               uuid primary key default gen_random_uuid(),
  adesivo_id       uuid not null references adesivos(id),
  destino_anterior text,
  destino_novo     text not null,
  alterado_por     uuid default auth.uid(),
  alterado_em      timestamptz not null default now()
);

create table if not exists keepalive (
  id      int primary key,
  ping_at timestamptz not null default now()
);
insert into keepalive (id, ping_at) values (1, now()) on conflict (id) do nothing;

-- Histórico + atualizado_em quando o destino muda
create or replace function registrar_mudanca_destino() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.destino is distinct from old.destino then
    insert into historico_destinos (adesivo_id, destino_anterior, destino_novo, alterado_por)
    values (old.id, old.destino, new.destino, auth.uid());
    new.atualizado_em := now();
  end if;
  return new;
end $$;

drop trigger if exists adesivos_mudanca_destino on adesivos;
create trigger adesivos_mudanca_destino
  before update of destino on adesivos
  for each row execute function registrar_mudanca_destino();

-- Keep-alive: qualquer pessoa (anon) pode chamar; só mexe na linha id = 1
create or replace function registrar_keepalive() returns void
language sql security definer set search_path = public as $$
  update keepalive set ping_at = now() where id = 1;
$$;
revoke all on function registrar_keepalive() from public;
grant execute on function registrar_keepalive() to anon, authenticated;

-- RLS
alter table adesivos           enable row level security;
alter table historico_destinos enable row level security;
alter table keepalive          enable row level security;

drop policy if exists adesivos_select on adesivos;
drop policy if exists adesivos_insert on adesivos;
drop policy if exists adesivos_update on adesivos;
create policy adesivos_select on adesivos for select to authenticated using (true);
create policy adesivos_insert on adesivos for insert to authenticated with check (criado_por = auth.uid());
create policy adesivos_update on adesivos for update to authenticated using (true) with check (true);
-- Colunas protegidas: clientes só alteram modelo, destino, ativo e destino_publicado. unidade e slug formam o link
-- impresso no carro e não mudam nunca; id, criado_por, criado_em e atualizado_em também não (o gatilho cuida do último).
-- Projetos novos do Supabase não liberam tabelas para a API sozinhos: os grants são explícitos.
revoke all on adesivos, historico_destinos, keepalive from anon, authenticated;
grant select, insert on adesivos to authenticated;
grant select on historico_destinos to authenticated;
grant select on keepalive to anon, authenticated;
grant update (modelo, destino, ativo, destino_publicado) on adesivos to authenticated;

-- sem política de delete: a lixeira do painel só esconde o adesivo (ativo = false)

drop policy if exists historico_select on historico_destinos;
create policy historico_select on historico_destinos for select to authenticated using (true);
-- sem insert/update/delete para ninguém: só o gatilho (security definer) escreve

-- keepalive: leitura pública (só guarda um horário), escrita apenas via registrar_keepalive()
drop policy if exists keepalive_select on keepalive;
create policy keepalive_select on keepalive for select to anon, authenticated using (true);

-- Chave que abre src/modelo/letras.bin, as letras do nome impresso no adesivo. A fonte é da BMW e o repositório é
-- público: por isso o arquivo vai cifrado e só quem entra no painel lê a chave. O valor nunca entra no repositório
-- (scripts/letras.py mostra o comando para gravar).
create table if not exists chaves (nome text primary key, valor text not null);
alter table chaves enable row level security;
revoke all on chaves from anon, authenticated;
grant select on chaves to authenticated;
drop policy if exists chaves_select on chaves;
create policy chaves_select on chaves for select to authenticated using (true);
