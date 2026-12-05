-- 0001_foundation: roles, RLS helpers, health metadata, hardening (ADR-0002).
-- Applied by src/core/data/server/migrate.ts inside one transaction, as the MIGRATION (owner)
-- role from DATABASE_MIGRATION_URL. Never edit once applied; add a new NNNN_name.sql instead
-- (checksums are enforced).
--
-- gen_random_uuid() is core since PostgreSQL 13, so no pgcrypto extension is needed.

-- ---------------------------------------------------------------------------
-- Roles
--
-- vault_app      NOLOGIN. Entered only with `SET LOCAL ROLE vault_app` inside a transaction
--                (db.withUser / db.withAnonymous). Owns nothing, no BYPASSRLS, so Row Level
--                Security always applies. All table grants for user data go to this role.
-- vault_runtime  The role the application server logs in as in production (DATABASE_URL).
--                Created NOLOGIN here; operations enable it out of band with
--                ALTER ROLE vault_runtime LOGIN PASSWORD <secret>  (never in a migration).
--                NOINHERIT + member of vault_app: it can SET ROLE vault_app but has NO table
--                privileges of its own, so RESET ROLE inside a transaction drops to a role that
--                can read nothing (fail closed). It owns nothing and cannot bypass RLS.
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'vault_app') then
    create role vault_app nologin noinherit nobypassrls;
  end if;
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'vault_runtime') then
    create role vault_runtime nologin noinherit nobypassrls nocreatedb nocreaterole;
  end if;
end
$$;

-- Membership gives vault_runtime the right to SET ROLE vault_app (NOINHERIT: no implicit
-- privileges). PG16+: SET defaults to true, INHERIT follows the member's NOINHERIT attribute.
grant vault_app to vault_runtime;

grant usage on schema public to vault_app;

-- ---------------------------------------------------------------------------
-- Hardening
-- * No temporary tables for PUBLIC/vault_app/vault_runtime: a temp table created inside one
--   user's transaction would survive on a pooled connection and shadow public tables (SEC-04).
-- * Supabase grants ALL on new public objects to its API roles anon/authenticated via
--   default privileges. The browser never talks to PostgREST, so strip those defaults for
--   objects created by the migration role (SEC-03). No-op where the roles do not exist.
-- ---------------------------------------------------------------------------
do $$
begin
  execute pg_catalog.format('revoke temporary on database %I from public', pg_catalog.current_database());
  execute pg_catalog.format(
    'revoke temporary on database %I from vault_app, vault_runtime',
    pg_catalog.current_database()
  );
  if exists (select 1 from pg_catalog.pg_roles where rolname = 'anon') then
    execute 'alter default privileges in schema public revoke all on tables from anon';
    execute 'alter default privileges in schema public revoke all on sequences from anon';
    execute 'alter default privileges in schema public revoke all on functions from anon';
  end if;
  if exists (select 1 from pg_catalog.pg_roles where rolname = 'authenticated') then
    execute 'alter default privileges in schema public revoke all on tables from authenticated';
    execute 'alter default privileges in schema public revoke all on sequences from authenticated';
    execute 'alter default privileges in schema public revoke all on functions from authenticated';
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Current user id for RLS policies. Reads the transaction-local `app.user_id` setting
-- (set via set_config(..., true)); '' or unset => NULL, so anonymous callers match no
-- owner policy. SECURITY INVOKER: it runs with the caller's (vault_app's) rights.
-- ---------------------------------------------------------------------------
create or replace function public.app_current_user_id()
returns uuid
language sql
stable
security invoker
set search_path = pg_catalog, public
as $$
  select nullif(pg_catalog.current_setting('app.user_id', true), '')::uuid
$$;

revoke all on function public.app_current_user_id() from public;
grant execute on function public.app_current_user_id() to vault_app;

-- ---------------------------------------------------------------------------
-- updated_at trigger helper. Attach per table:
--   create trigger <table>_touch_updated_at before update on public.<table>
--     for each row execute function public.app_touch_updated_at();
-- ---------------------------------------------------------------------------
create or replace function public.app_touch_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = pg_catalog, public
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end
$$;

revoke all on function public.app_touch_updated_at() from public;
grant execute on function public.app_touch_updated_at() to vault_app;

-- ---------------------------------------------------------------------------
-- RLS CONVENTION — every user-data table MUST follow this template (tests required:
-- two-user isolation for select/insert/update/delete, see tests/data/rls.test.ts):
--
--   create table public.<table> (
--     id         uuid primary key default gen_random_uuid(),
--     owner_id   uuid not null,
--     ...columns (ciphertext only for sensitive fields)...,
--     created_at timestamptz not null default now(),
--     updated_at timestamptz not null default now()
--   );
--   alter table public.<table> enable row level security;
--   alter table public.<table> force row level security;   -- applies even to the owner
--   create policy <table>_owner_select on public.<table> for select to vault_app
--     using (owner_id = public.app_current_user_id());
--   create policy <table>_owner_insert on public.<table> for insert to vault_app
--     with check (owner_id = public.app_current_user_id());
--   create policy <table>_owner_update on public.<table> for update to vault_app
--     using (owner_id = public.app_current_user_id())
--     with check (owner_id = public.app_current_user_id());
--   create policy <table>_owner_delete on public.<table> for delete to vault_app
--     using (owner_id = public.app_current_user_id());
--   revoke all on public.<table> from public;
--   grant select, insert, update, delete on public.<table> to vault_app;
--   create trigger <table>_touch_updated_at before update on public.<table>
--     for each row execute function public.app_touch_updated_at();
--
-- Always schema-qualify table names (public.<table>) in application SQL.
-- Never grant to public, vault_runtime, anon or authenticated: the app reaches the
-- database only from the server, as vault_app. Never add BYPASSRLS anywhere.
-- ---------------------------------------------------------------------------

-- ---------------------------------------------------------------------------
-- app_meta: non-user, non-sensitive key/value metadata (schema version, used by
-- /api/health). RLS enabled + forced: vault_app may only SELECT; the table owner (the
-- migration role) keeps access through an explicit policy because FORCE applies to it too.
-- Never store secrets or user data here.
-- ---------------------------------------------------------------------------
create table if not exists public.app_meta (
  key   text primary key,
  value text not null
);

alter table public.app_meta enable row level security;
alter table public.app_meta force row level security;

drop policy if exists app_meta_read on public.app_meta;
create policy app_meta_read on public.app_meta for select to vault_app using (true);

do $$
declare
  owner_name text;
begin
  select pg_catalog.pg_get_userbyid(c.relowner) into owner_name
  from pg_catalog.pg_class c
  where c.oid = 'public.app_meta'::regclass;
  execute 'drop policy if exists app_meta_owner_all on public.app_meta';
  execute pg_catalog.format(
    'create policy app_meta_owner_all on public.app_meta for all to %I using (true) with check (true)',
    owner_name
  );
end
$$;

revoke all on table public.app_meta from public;
do $$
begin
  if exists (select 1 from pg_catalog.pg_roles where rolname = 'anon') then
    execute 'revoke all on table public.app_meta from anon';
  end if;
  if exists (select 1 from pg_catalog.pg_roles where rolname = 'authenticated') then
    execute 'revoke all on table public.app_meta from authenticated';
  end if;
end
$$;
grant select on table public.app_meta to vault_app;

insert into public.app_meta (key, value) values ('schema', '1')
on conflict (key) do nothing;
