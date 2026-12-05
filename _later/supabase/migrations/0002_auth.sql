-- 0002_auth: account authentication (docs/security/AUTH_DESIGN.md §6, ADR-0004).
-- Applied as the MIGRATION (owner) role, in one transaction. Never edit once applied.
--
-- The server never receives the master password or any vault key. It stores only:
--   * scrypt verifiers of the client-derived authKey / recoveryAuthKey (+ per-user random salts),
--   * the client's Argon2id parameters (kdf) and the wrapped vault key envelopes (wrap_mp, wrap_rk),
--   * SHA-256 hashes of opaque session and recovery tokens.
--
-- Access model
--   * Pre-session operations (no user yet) go through the SECURITY DEFINER functions below,
--     called as vault_app via db.withAnonymous. They run as the migration owner with a fixed
--     search_path, take narrow inputs and return narrow outputs. EXECUTE: vault_app only.
--   * Post-session operations run through db.withUser (vault_app + app.user_id) and RLS. vault_app
--     gets column-level grants only where needed (it can never read sessions.token_hash or the
--     recovery verifier).
--   * auth_rate_limits, recovery_tokens, app_secrets: no vault_app access at all.
--   * Every table: ENABLE + FORCE RLS; the owner keeps access through an explicit owner policy
--     (FORCE applies to the owner too), which is what the definer functions rely on.

-- ---------------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------------
create table public.users (
  id            uuid primary key,
  email         text not null unique,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  kdf           jsonb not null,
  auth_hash     bytea not null,
  auth_salt     bytea not null,
  recovery_hash bytea not null,
  recovery_salt bytea not null,
  wrap_mp       jsonb not null,
  wrap_rk       jsonb not null,
  key_version   integer not null default 1,
  deleted_at    timestamptz,
  constraint users_email_shape check (
    email = lower(email) and char_length(email) between 3 and 254 and position('@' in email) > 1
  ),
  constraint users_hash_lengths check (
    octet_length(auth_hash) = 32 and octet_length(auth_salt) = 16
    and octet_length(recovery_hash) = 32 and octet_length(recovery_salt) = 16
  ),
  -- Defence in depth for the KDF floor (also enforced by zod in the Route Handlers).
  constraint users_kdf_floor check (
    jsonb_typeof(kdf) = 'object'
    and kdf ->> 'alg' = 'argon2id'
    and kdf ->> 'v' = '19'
    and jsonb_typeof(kdf -> 'm') = 'number' and (kdf ->> 'm')::numeric >= 47104
    and jsonb_typeof(kdf -> 't') = 'number' and (kdf ->> 't')::numeric >= 2
    and jsonb_typeof(kdf -> 'p') = 'number' and (kdf ->> 'p')::numeric between 1 and 4
    and jsonb_typeof(kdf -> 'salt') = 'string'
  ),
  constraint users_wrap_shape check (
    jsonb_typeof(wrap_mp) = 'object' and wrap_mp ->> 'alg' = 'A256GCM' and wrap_mp ->> 'v' = '1'
    and jsonb_typeof(wrap_rk) = 'object' and wrap_rk ->> 'alg' = 'A256GCM' and wrap_rk ->> 'v' = '1'
  ),
  constraint users_key_version check (key_version >= 1)
);

alter table public.users enable row level security;
alter table public.users force row level security;

create policy users_self_select on public.users for select to vault_app
  using (id = public.app_current_user_id() and deleted_at is null);
create policy users_self_update on public.users for update to vault_app
  using (id = public.app_current_user_id() and deleted_at is null)
  with check (id = public.app_current_user_id());
create policy users_self_delete on public.users for delete to vault_app
  using (id = public.app_current_user_id());

revoke all on table public.users from public;
-- No INSERT (sign-up is auth_signup). No recovery_hash/recovery_salt (recovery is pre-session).
grant select (id, email, created_at, updated_at, kdf, auth_hash, auth_salt, wrap_mp, wrap_rk, key_version, deleted_at)
  on table public.users to vault_app;
grant update (kdf, auth_hash, auth_salt, wrap_mp) on table public.users to vault_app;
grant delete on table public.users to vault_app;

create trigger users_touch_updated_at before update on public.users
  for each row execute function public.app_touch_updated_at();

-- ---------------------------------------------------------------------------
-- sessions (token_hash = SHA-256 of the 32-byte cookie token; the token itself is never stored)
-- ---------------------------------------------------------------------------
create table public.sessions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.users (id) on delete cascade,
  token_hash   bytea not null unique,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at   timestamptz not null,
  reauth_at    timestamptz,
  label        text not null default 'Unknown device',
  revoked_at   timestamptz,
  constraint sessions_token_hash_length check (octet_length(token_hash) = 32),
  constraint sessions_label_length check (char_length(label) between 1 and 64)
);

create index sessions_user_id_idx on public.sessions (user_id);

alter table public.sessions enable row level security;
alter table public.sessions force row level security;

create policy sessions_owner_select on public.sessions for select to vault_app
  using (user_id = public.app_current_user_id());
create policy sessions_owner_update on public.sessions for update to vault_app
  using (user_id = public.app_current_user_id())
  with check (user_id = public.app_current_user_id());

revoke all on table public.sessions from public;
-- Never token_hash. Sessions are created only by auth_create_session / auth_recovery_finish.
grant select (id, user_id, created_at, last_seen_at, expires_at, reauth_at, label, revoked_at)
  on table public.sessions to vault_app;
grant update (revoked_at, reauth_at) on table public.sessions to vault_app;

-- ---------------------------------------------------------------------------
-- auth_rate_limits: fixed-window counters keyed by HMAC(pepper, purpose|ip|email). Privileged only.
-- ---------------------------------------------------------------------------
create table public.auth_rate_limits (
  key          bytea not null,
  window_start timestamptz not null,
  count        integer not null,
  primary key (key, window_start),
  constraint auth_rate_limits_key_length check (octet_length(key) = 32)
);
create index auth_rate_limits_window_idx on public.auth_rate_limits (window_start);

-- ---------------------------------------------------------------------------
-- recovery_tokens: short-lived (10 min), single-use. Privileged only.
-- ---------------------------------------------------------------------------
create table public.recovery_tokens (
  token_hash bytea primary key,
  user_id    uuid not null references public.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at    timestamptz,
  constraint recovery_tokens_hash_length check (octet_length(token_hash) = 32)
);
create index recovery_tokens_user_id_idx on public.recovery_tokens (user_id);

-- ---------------------------------------------------------------------------
-- app_secrets: development-only server pepper storage (PV_SERVER_PEPPER is required in
-- production). Read only through the privileged connection (PGlite superuser in dev).
-- ---------------------------------------------------------------------------
create table public.app_secrets (
  name       text primary key,
  value      bytea not null,
  created_at timestamptz not null default now()
);

-- RLS on the privileged-only tables (no vault_app policy, no grants) + owner policies for all.
do $$
declare
  t text;
  owner_name text;
begin
  foreach t in array array['auth_rate_limits', 'recovery_tokens', 'app_secrets'] loop
    execute pg_catalog.format('alter table public.%I enable row level security', t);
    execute pg_catalog.format('alter table public.%I force row level security', t);
    execute pg_catalog.format('revoke all on table public.%I from public', t);
  end loop;
  foreach t in array array['users', 'sessions', 'auth_rate_limits', 'recovery_tokens', 'app_secrets'] loop
    select pg_catalog.pg_get_userbyid(c.relowner) into owner_name
      from pg_catalog.pg_class c where c.oid = pg_catalog.format('public.%I', t)::regclass;
    execute pg_catalog.format(
      'create policy %I on public.%I for all to %I using (true) with check (true)',
      t || '_owner_all', t, owner_name
    );
    if exists (select 1 from pg_catalog.pg_roles where rolname = 'anon') then
      execute pg_catalog.format('revoke all on table public.%I from anon', t);
    end if;
    if exists (select 1 from pg_catalog.pg_roles where rolname = 'authenticated') then
      execute pg_catalog.format('revoke all on table public.%I from authenticated', t);
    end if;
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- SECURITY DEFINER functions (pre-session). Each: fixed search_path, schema-qualified names,
-- explicit input checks, EXECUTE revoked from PUBLIC and granted to vault_app only.
-- Lifetimes live here, not in callers: session idle 12 h / absolute 7 d, recovery token 10 min,
-- re-authentication window 5 min.
-- ---------------------------------------------------------------------------

-- KDF parameters of an active account, or NULL (caller substitutes deterministic fake params).
create function public.auth_prelogin_material(p_email text)
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select u.kdf from public.users u
   where p_email is not null and char_length(p_email) <= 254
     and u.email = p_email and u.deleted_at is null
$$;

-- Creates an account. Returns false if the id or email already exists (no row written).
create function public.auth_signup(
  p_user_id uuid, p_email text, p_kdf jsonb,
  p_auth_hash bytea, p_auth_salt bytea, p_recovery_hash bytea, p_recovery_salt bytea,
  p_wrap_mp jsonb, p_wrap_rk jsonb
)
returns boolean
language plpgsql
volatile
security definer
set search_path = pg_catalog, public
as $$
declare
  v_rows integer;
begin
  if p_user_id is null or p_email is null then
    raise exception 'auth_signup: invalid input' using errcode = '22023';
  end if;
  insert into public.users as u
    (id, email, kdf, auth_hash, auth_salt, recovery_hash, recovery_salt, wrap_mp, wrap_rk)
  values
    (p_user_id, p_email, p_kdf, p_auth_hash, p_auth_salt, p_recovery_hash, p_recovery_salt, p_wrap_mp, p_wrap_rk)
  on conflict do nothing;
  get diagnostics v_rows = row_count;
  return v_rows = 1;
end
$$;

-- Verifier material for constant-time comparison in Node. No row for unknown/deleted accounts.
create function public.auth_login_material(p_email text)
returns table (user_id uuid, auth_hash bytea, auth_salt bytea, kdf jsonb, wrap_mp jsonb, key_version integer)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select u.id, u.auth_hash, u.auth_salt, u.kdf, u.wrap_mp, u.key_version
    from public.users u
   where p_email is not null and char_length(p_email) <= 254
     and u.email = p_email and u.deleted_at is null
$$;

-- Creates a session for an active account (absolute expiry 7 days) and purges that account's
-- dead sessions. No row if the account does not exist.
create function public.auth_create_session(p_user_id uuid, p_token_hash bytea, p_label text)
returns table (session_id uuid, expires_at timestamptz)
language plpgsql
volatile
security definer
set search_path = pg_catalog, public
as $$
#variable_conflict use_column
begin
  if p_user_id is null or p_token_hash is null or octet_length(p_token_hash) <> 32
     or p_label is null or char_length(p_label) not between 1 and 64 then
    raise exception 'auth_create_session: invalid input' using errcode = '22023';
  end if;
  if not exists (select 1 from public.users u where u.id = p_user_id and u.deleted_at is null) then
    return;
  end if;
  delete from public.sessions s
   where s.user_id = p_user_id
     and (s.revoked_at is not null or s.expires_at <= now() or s.last_seen_at <= now() - interval '12 hours');
  return query
    insert into public.sessions as s (user_id, token_hash, expires_at, label)
    values (p_user_id, p_token_hash, now() + interval '7 days', p_label)
    returning s.id, s.expires_at;
end
$$;

-- Resolves a session token hash. Rejects (and purges) revoked, idle (12 h) or absolutely
-- expired sessions and sessions of deleted accounts. Slides last_seen_at at most once a minute.
-- expires_at = effective expiry (earliest of idle and absolute). reauth_fresh = reauth within 5 min.
create function public.auth_resolve_session(p_token_hash bytea)
returns table (
  session_id uuid, user_id uuid, email text, created_at timestamptz, last_seen_at timestamptz,
  expires_at timestamptz, reauth_valid_until timestamptz, reauth_fresh boolean
)
language plpgsql
volatile
security definer
set search_path = pg_catalog, public
as $$
#variable_conflict use_column
declare
  r record;
  v_seen timestamptz;
begin
  if p_token_hash is null or octet_length(p_token_hash) <> 32 then
    return;
  end if;
  select s.id, s.user_id, u.email, s.created_at, s.last_seen_at, s.expires_at, s.reauth_at,
         s.revoked_at, u.deleted_at
    into r
    from public.sessions s
    join public.users u on u.id = s.user_id
   where s.token_hash = p_token_hash;
  if not found then
    return;
  end if;
  if r.revoked_at is not null or r.deleted_at is not null or r.expires_at <= now()
     or r.last_seen_at <= now() - interval '12 hours' then
    delete from public.sessions s where s.id = r.id;
    return;
  end if;
  v_seen := r.last_seen_at;
  if v_seen < now() - interval '1 minute' then
    update public.sessions s set last_seen_at = now() where s.id = r.id;
    v_seen := now();
  end if;
  return query select
    r.id, r.user_id, r.email, r.created_at, v_seen,
    least(r.expires_at, v_seen + interval '12 hours'),
    case when r.reauth_at is null then null else r.reauth_at + interval '5 minutes' end,
    coalesce(r.reauth_at > now() - interval '5 minutes' and r.reauth_at <= now(), false);
end
$$;

-- Fixed-window counter. Counts every hit (also denied ones). retry_after in whole seconds.
create function public.auth_rate_limit_hit(p_key bytea, p_window_seconds integer, p_limit integer)
returns table (allowed boolean, retry_after integer)
language plpgsql
volatile
security definer
set search_path = pg_catalog, public
as $$
#variable_conflict use_column
declare
  v_start timestamptz;
  v_count integer;
begin
  if p_key is null or octet_length(p_key) <> 32
     or p_window_seconds is null or p_window_seconds not between 1 and 86400
     or p_limit is null or p_limit not between 1 and 100000 then
    raise exception 'auth_rate_limit_hit: invalid input' using errcode = '22023';
  end if;
  v_start := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  insert into public.auth_rate_limits as r (key, window_start, count)
  values (p_key, v_start, 1)
  on conflict (key, window_start) do update set count = least(r.count, 2147483646) + 1
  returning r.count into v_count;
  delete from public.auth_rate_limits r where r.key = p_key and r.window_start < v_start;
  if random() < 0.01 then
    delete from public.auth_rate_limits r where r.window_start < now() - interval '2 days';
  end if;
  return query select
    v_count <= p_limit,
    greatest(1, ceil(extract(epoch from (v_start + make_interval(secs => p_window_seconds) - now()))))::integer;
end
$$;

-- Recovery verifier material. No row for unknown/deleted accounts.
create function public.auth_recovery_material(p_email text)
returns table (user_id uuid, recovery_hash bytea, recovery_salt bytea, wrap_rk jsonb, key_version integer)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select u.id, u.recovery_hash, u.recovery_salt, u.wrap_rk, u.key_version
    from public.users u
   where p_email is not null and char_length(p_email) <= 254
     and u.email = p_email and u.deleted_at is null
$$;

-- Issues a single-use recovery token (10 min) after the caller verified recoveryAuthKey.
-- Any earlier token of the account is invalidated.
create function public.auth_recovery_issue(p_user_id uuid, p_token_hash bytea)
returns timestamptz
language plpgsql
volatile
security definer
set search_path = pg_catalog, public
as $$
declare
  v_expires timestamptz := now() + interval '10 minutes';
begin
  if p_user_id is null or p_token_hash is null or octet_length(p_token_hash) <> 32 then
    raise exception 'auth_recovery_issue: invalid input' using errcode = '22023';
  end if;
  if not exists (select 1 from public.users u where u.id = p_user_id and u.deleted_at is null) then
    return null;
  end if;
  delete from public.recovery_tokens t where t.user_id = p_user_id;
  insert into public.recovery_tokens (token_hash, user_id, expires_at) values (p_token_hash, p_user_id, v_expires);
  return v_expires;
end
$$;

-- Completes recovery atomically: consumes the token (single use, unexpired), replaces the
-- master-password and recovery verifiers + wraps, revokes every session, creates a new one.
-- No row if the token is unknown, used or expired.
create function public.auth_recovery_finish(
  p_token_hash bytea, p_kdf jsonb,
  p_auth_hash bytea, p_auth_salt bytea, p_recovery_hash bytea, p_recovery_salt bytea,
  p_wrap_mp jsonb, p_wrap_rk jsonb,
  p_session_token_hash bytea, p_label text
)
returns table (user_id uuid, session_id uuid, expires_at timestamptz)
language plpgsql
volatile
security definer
set search_path = pg_catalog, public
as $$
#variable_conflict use_column
declare
  v_user uuid;
begin
  if p_token_hash is null or octet_length(p_token_hash) <> 32
     or p_session_token_hash is null or octet_length(p_session_token_hash) <> 32
     or p_label is null or char_length(p_label) not between 1 and 64 then
    raise exception 'auth_recovery_finish: invalid input' using errcode = '22023';
  end if;
  update public.recovery_tokens t set used_at = now()
   where t.token_hash = p_token_hash and t.used_at is null and t.expires_at > now()
  returning t.user_id into v_user;
  if v_user is null then
    return;
  end if;
  update public.users u
     set kdf = p_kdf, auth_hash = p_auth_hash, auth_salt = p_auth_salt,
         recovery_hash = p_recovery_hash, recovery_salt = p_recovery_salt,
         wrap_mp = p_wrap_mp, wrap_rk = p_wrap_rk
   where u.id = v_user and u.deleted_at is null;
  if not found then
    return;
  end if;
  delete from public.recovery_tokens t where t.user_id = v_user and t.token_hash <> p_token_hash;
  update public.sessions s set revoked_at = now() where s.user_id = v_user and s.revoked_at is null;
  return query
    insert into public.sessions as s (user_id, token_hash, expires_at, label)
    values (v_user, p_session_token_hash, now() + interval '7 days', p_label)
    returning s.user_id, s.id, s.expires_at;
end
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.auth_prelogin_material(text)',
    'public.auth_signup(uuid, text, jsonb, bytea, bytea, bytea, bytea, jsonb, jsonb)',
    'public.auth_login_material(text)',
    'public.auth_create_session(uuid, bytea, text)',
    'public.auth_resolve_session(bytea)',
    'public.auth_rate_limit_hit(bytea, integer, integer)',
    'public.auth_recovery_material(text)',
    'public.auth_recovery_issue(uuid, bytea)',
    'public.auth_recovery_finish(bytea, jsonb, bytea, bytea, bytea, bytea, jsonb, jsonb, bytea, text)'
  ] loop
    execute 'revoke all on function ' || f || ' from public';
    if exists (select 1 from pg_catalog.pg_roles where rolname = 'anon') then
      execute 'revoke all on function ' || f || ' from anon';
    end if;
    if exists (select 1 from pg_catalog.pg_roles where rolname = 'authenticated') then
      execute 'revoke all on function ' || f || ' from authenticated';
    end if;
    execute 'grant execute on function ' || f || ' to vault_app';
  end loop;
end
$$;


