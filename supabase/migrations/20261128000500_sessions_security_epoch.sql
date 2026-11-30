-- Sessions, server-side revocation, Vault security epoch, security events, trusted devices.
--
-- Every owner policy additionally requires that the request's access token belongs to a live
-- auth.sessions row (vault_session_active), so a token whose session was revoked or signed out is
-- rejected immediately instead of working until it expires. service_role bypasses RLS as before.

-- ---------------------------------------------------------------------------
-- Session helpers
-- ---------------------------------------------------------------------------
create or replace function public.vault_request_session_id()
returns uuid
language sql
stable
security invoker
set search_path = ''
as $$
  select case
    when (auth.jwt() ->> 'session_id') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then (auth.jwt() ->> 'session_id')::uuid
  end
$$;
revoke all on function public.vault_request_session_id() from public, anon, authenticated;
grant execute on function public.vault_request_session_id() to authenticated, service_role;

create or replace function public.vault_session_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.sessions s
    where s.id = public.vault_request_session_id()
      and s.user_id = auth.uid()
      and (s.not_after is null or s.not_after > now())
  )
$$;
revoke all on function public.vault_session_active() from public, anon, authenticated;
grant execute on function public.vault_session_active() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Owner policies: recreated with the live-session requirement
-- ---------------------------------------------------------------------------
drop policy if exists vault_keyring_select_own on public.vault_keyring;
drop policy if exists vault_keyring_insert_own on public.vault_keyring;
drop policy if exists vault_keyring_update_own on public.vault_keyring;
create policy vault_keyring_select_own on public.vault_keyring
  for select to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy vault_keyring_insert_own on public.vault_keyring
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy vault_keyring_update_own on public.vault_keyring
  for update to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()))
  with check (user_id = (select auth.uid()) and (select public.vault_session_active()));

drop policy if exists vault_items_select_own on public.vault_items;
drop policy if exists vault_items_insert_own on public.vault_items;
drop policy if exists vault_items_update_own on public.vault_items;
create policy vault_items_select_own on public.vault_items
  for select to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy vault_items_insert_own on public.vault_items
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy vault_items_update_own on public.vault_items
  for update to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()))
  with check (user_id = (select auth.uid()) and (select public.vault_session_active()));

drop policy if exists vault_item_revisions_select_own on public.vault_item_revisions;
create policy vault_item_revisions_select_own on public.vault_item_revisions
  for select to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()));

drop policy if exists attachments_select_own on public.attachments;
drop policy if exists attachments_insert_own on public.attachments;
drop policy if exists attachments_update_own on public.attachments;
drop policy if exists attachments_delete_own on public.attachments;
create policy attachments_select_own on public.attachments
  for select to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy attachments_insert_own on public.attachments
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy attachments_update_own on public.attachments
  for update to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()))
  with check (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy attachments_delete_own on public.attachments
  for delete to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()));

drop policy if exists shares_select_own on public.shares;
drop policy if exists shares_insert_own on public.shares;
drop policy if exists shares_update_own on public.shares;
drop policy if exists shares_delete_own on public.shares;
create policy shares_select_own on public.shares
  for select to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy shares_insert_own on public.shares
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy shares_update_own on public.shares
  for update to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()))
  with check (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy shares_delete_own on public.shares
  for delete to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()));

drop policy if exists share_access_log_select_own on public.share_access_log;
create policy share_access_log_select_own on public.share_access_log
  for select to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()));

drop policy if exists devices_select_own on public.devices;
drop policy if exists devices_insert_own on public.devices;
drop policy if exists devices_update_own on public.devices;
drop policy if exists devices_delete_own on public.devices;
create policy devices_select_own on public.devices
  for select to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy devices_insert_own on public.devices
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy devices_update_own on public.devices
  for update to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()))
  with check (user_id = (select auth.uid()) and (select public.vault_session_active()));
create policy devices_delete_own on public.devices
  for delete to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()));

drop policy if exists vault_attachments_select_own on storage.objects;
drop policy if exists vault_attachments_insert_own on storage.objects;
drop policy if exists vault_attachments_update_own on storage.objects;
drop policy if exists vault_attachments_delete_own on storage.objects;
drop policy if exists vault_shares_select_own on storage.objects;
drop policy if exists vault_shares_insert_own on storage.objects;
drop policy if exists vault_shares_update_own on storage.objects;
drop policy if exists vault_shares_delete_own on storage.objects;

create policy vault_attachments_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and (select public.vault_session_active())
  );
create policy vault_attachments_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and array_length(storage.foldername(name), 1) = 1
    and (select public.vault_session_active())
  );
create policy vault_attachments_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and (select public.vault_session_active())
  )
  with check (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and array_length(storage.foldername(name), 1) = 1
    and (select public.vault_session_active())
  );
create policy vault_attachments_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and (select public.vault_session_active())
  );

create policy vault_shares_select_own on storage.objects
  for select to authenticated
  using (
    bucket_id = 'shares'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and (select public.vault_session_active())
  );
create policy vault_shares_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'shares'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and array_length(storage.foldername(name), 1) >= 2
    and (select public.vault_session_active())
  );
create policy vault_shares_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'shares'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and (select public.vault_session_active())
  )
  with check (
    bucket_id = 'shares'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and array_length(storage.foldername(name), 1) >= 2
    and (select public.vault_session_active())
  );
create policy vault_shares_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'shares'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and (select public.vault_session_active())
  );

-- ---------------------------------------------------------------------------
-- vault_upsert_item: same semantics, plus an explicit live-session check
-- ---------------------------------------------------------------------------
create or replace function public.vault_upsert_item(
  p_id text,
  p_collection text,
  p_envelope jsonb,
  p_base_revision integer,
  p_deleted boolean default false,
  p_client_updated_at timestamptz default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_deleted boolean := coalesce(p_deleted, false);
  v_envelope jsonb := case when coalesce(p_deleted, false) then null else p_envelope end;
  v_row public.vault_items%rowtype;
begin
  if v_uid is null then
    raise exception 'VAULT_NOT_AUTHENTICATED' using errcode = '42501';
  end if;
  if (select auth.role()) is distinct from 'service_role' and not (select public.vault_session_active()) then
    raise exception 'VAULT_SESSION_REVOKED' using errcode = '42501';
  end if;
  if p_base_revision is null or p_base_revision < 0 then
    raise exception 'VAULT_INVALID_BASE_REVISION' using errcode = '22023';
  end if;
  if not v_deleted and v_envelope is null then
    raise exception 'VAULT_ENVELOPE_REQUIRED' using errcode = '22023';
  end if;

  select * into v_row
  from public.vault_items
  where user_id = v_uid and id = p_id
  for update;

  if not found then
    if p_base_revision <> 0 then
      return jsonb_build_object(
        'status', 'conflict',
        'revision', 0,
        'seq', null,
        'server_envelope', null,
        'server_deleted', null,
        'server_client_updated_at', null
      );
    end if;

    insert into public.vault_items as t (user_id, id, collection, envelope, deleted, client_updated_at)
    values (v_uid, p_id, p_collection, v_envelope, v_deleted, p_client_updated_at)
    on conflict (user_id, id) do nothing
    returning t.* into v_row;

    if found then
      return jsonb_build_object(
        'status', 'ok',
        'revision', v_row.revision,
        'seq', v_row.seq,
        'server_envelope', v_row.envelope,
        'server_deleted', v_row.deleted,
        'server_client_updated_at', v_row.client_updated_at
      );
    end if;

    select * into v_row
    from public.vault_items
    where user_id = v_uid and id = p_id
    for update;
  end if;

  if v_row.collection is distinct from p_collection then
    raise exception 'VAULT_COLLECTION_MISMATCH' using errcode = '22023';
  end if;

  -- Idempotent replay: the same write was already applied (create retried, or the response of
  -- a successful update was lost and the client retries with the same base revision).
  if (p_base_revision = 0 or v_row.revision = p_base_revision + 1)
     and v_row.envelope is not distinct from v_envelope
     and v_row.deleted = v_deleted then
    return jsonb_build_object(
      'status', 'ok',
      'revision', v_row.revision,
      'seq', v_row.seq,
      'server_envelope', v_row.envelope,
      'server_deleted', v_row.deleted,
      'server_client_updated_at', v_row.client_updated_at
    );
  end if;

  if v_row.revision <> p_base_revision then
    return jsonb_build_object(
      'status', 'conflict',
      'revision', v_row.revision,
      'seq', v_row.seq,
      'server_envelope', v_row.envelope,
      'server_deleted', v_row.deleted,
      'server_client_updated_at', v_row.client_updated_at
    );
  end if;

  update public.vault_items as t
  set envelope = v_envelope,
      deleted = v_deleted,
      client_updated_at = p_client_updated_at
  where t.user_id = v_uid and t.id = p_id
  returning t.* into v_row;

  return jsonb_build_object(
    'status', 'ok',
    'revision', v_row.revision,
    'seq', v_row.seq,
    'server_envelope', v_row.envelope,
    'server_deleted', v_row.deleted,
    'server_client_updated_at', v_row.client_updated_at
  );
end;
$$;
revoke all on function public.vault_upsert_item(text, text, jsonb, integer, boolean, timestamptz)
  from public, anon, authenticated;
grant execute on function public.vault_upsert_item(text, text, jsonb, integer, boolean, timestamptz)
  to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Vault security epoch: bumps whenever a wrapped Vault key changes
-- ---------------------------------------------------------------------------
alter table public.vault_keyring add column if not exists unlock_epoch integer not null default 1;
alter table public.vault_keyring drop constraint if exists vault_keyring_unlock_epoch_check;
alter table public.vault_keyring add constraint vault_keyring_unlock_epoch_check check (unlock_epoch >= 1);

create or replace function public.vault_keyring_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.user_id is distinct from old.user_id then
      raise exception 'VAULT_IMMUTABLE_COLUMN' using errcode = '22023';
    end if;
    if new.key_version < old.key_version then
      raise exception 'VAULT_KEY_VERSION_DOWNGRADE' using errcode = '22023';
    end if;
    new.created_at := old.created_at;
    new.unlock_epoch := old.unlock_epoch + case
      when new.wrapped_key is distinct from old.wrapped_key
        or new.wrapped_key_recovery is distinct from old.wrapped_key_recovery then 1
      else 0
    end;
  else
    new.created_at := now();
    new.unlock_epoch := 1;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.vault_keyring_before_write() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'vault_keyring'
     ) then
    alter publication supabase_realtime add table public.vault_keyring;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- devices: trust, session binding, revocation
-- ---------------------------------------------------------------------------
-- Rules for API callers (role authenticated); service_role is unrestricted:
--   * session_id is always the caller's own session on insert, and can only be re-bound to the
--     caller's own session. Re-binding drops trust: a new session never inherits it.
--   * trusted can be set to true only by the session the row is bound to (a device trusts
--     itself); any live session may set it to false.
--   * revoked_at is stamped by the server; a revoked row is terminal (no updates, no un-revoke,
--     no re-trust). A revoked device that signs in again registers a new row, which shows up as
--     a new device instead of silently regaining trust.
alter table public.devices add column if not exists trusted boolean not null default false;
alter table public.devices add column if not exists session_id uuid;
alter table public.devices add column if not exists revoked_at timestamptz;

create index if not exists devices_user_session_idx on public.devices (user_id, session_id);

create or replace function public.devices_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_restricted boolean := current_user = 'authenticated';
  v_session uuid := public.vault_request_session_id();
begin
  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id or new.user_id is distinct from old.user_id then
      raise exception 'VAULT_IMMUTABLE_COLUMN' using errcode = '22023';
    end if;
    new.created_at := old.created_at;
    if v_restricted then
      if old.revoked_at is not null then
        raise exception 'VAULT_DEVICE_REVOKED' using errcode = '22023';
      end if;
      if new.session_id is distinct from old.session_id then
        if v_session is null or new.session_id is distinct from v_session then
          raise exception 'VAULT_DEVICE_SESSION_MISMATCH' using errcode = '42501';
        end if;
        if old.trusted then
          new.trusted := false;
        end if;
      end if;
      if new.trusted and not old.trusted
         and (v_session is null or new.session_id is distinct from v_session) then
        raise exception 'VAULT_DEVICE_SESSION_MISMATCH' using errcode = '42501';
      end if;
      if new.revoked_at is not null then
        new.revoked_at := now();
      end if;
    end if;
  else
    new.created_at := now();
    if v_restricted then
      new.session_id := v_session;
      new.revoked_at := null;
    end if;
  end if;
  if new.revoked_at is not null then
    new.trusted := false;
  end if;
  return new;
end;
$$;
revoke all on function public.devices_before_write() from public, anon, authenticated;

revoke insert, update on table public.devices from authenticated;
grant insert (id, user_id, label, last_seen_at, offline_enabled, trusted)
  on table public.devices to authenticated;
grant update (id, user_id, label, last_seen_at, offline_enabled, trusted, session_id, revoked_at)
  on table public.devices to authenticated;

-- ---------------------------------------------------------------------------
-- security_events: account / Vault security timeline (owner read-only)
-- ---------------------------------------------------------------------------
create table if not exists public.security_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  at timestamptz not null default now(),
  device text,
  approx_location text,
  session_id uuid,
  constraint security_events_kind_check check (kind in (
    'signed_in', 'signed_out', 'account_password_changed', 'password_reset',
    'session_revoked', 'other_sessions_revoked', 'all_sessions_revoked',
    'master_password_changed', 'recovery_used', 'recovery_key_regenerated',
    'offline_enabled', 'offline_disabled', 'backup_exported', 'backup_restored', 'device_removed'
  )),
  constraint security_events_device_check check (
    device is null or (char_length(device) between 1 and 64 and device !~ '[[:cntrl:]]')
  ),
  constraint security_events_approx_location_check check (
    approx_location is null or (char_length(approx_location) between 1 and 80 and approx_location !~ '[[:cntrl:]]')
  )
);

create index if not exists security_events_user_at_idx on public.security_events (user_id, at desc);
create index if not exists security_events_at_idx on public.security_events (at);

create or replace function public.security_events_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.at := now();
  return new;
end;
$$;
revoke all on function public.security_events_before_insert() from public, anon, authenticated;

drop trigger if exists security_events_before_insert on public.security_events;
create trigger security_events_before_insert
  before insert on public.security_events
  for each row execute function public.security_events_before_insert();

alter table public.security_events enable row level security;

drop policy if exists security_events_select_own on public.security_events;
create policy security_events_select_own on public.security_events
  for select to authenticated
  using (user_id = (select auth.uid()) and (select public.vault_session_active()));

revoke all on table public.security_events from public, anon, authenticated;
grant select on table public.security_events to authenticated;
grant select, insert, delete on table public.security_events to service_role;

-- Client-originated events only; server-observed kinds (sign-in, sign-out, account password,
-- session revocation) are written by service_role or by the session RPCs below.
create or replace function public.record_security_event(p_kind text, p_device text default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_device text := nullif(left(btrim(regexp_replace(coalesce(p_device, ''), '[[:cntrl:]]+', ' ', 'g')), 64), '');
begin
  if v_uid is null then
    raise exception 'VAULT_NOT_AUTHENTICATED' using errcode = '42501';
  end if;
  if not public.vault_session_active() then
    raise exception 'VAULT_SESSION_REVOKED' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in (
    'master_password_changed', 'recovery_used', 'recovery_key_regenerated',
    'offline_enabled', 'offline_disabled', 'backup_exported', 'backup_restored', 'device_removed'
  ) then
    raise exception 'VAULT_EVENT_KIND_INVALID' using errcode = '22023';
  end if;
  if not public.check_rate_limit('security_event:' || v_uid::text, 20, 600) then
    return false;
  end if;
  insert into public.security_events (user_id, kind, device, session_id)
  values (v_uid, p_kind, v_device, public.vault_request_session_id());
  return true;
end;
$$;
revoke all on function public.record_security_event(text, text) from public, anon, authenticated, service_role;
grant execute on function public.record_security_event(text, text) to authenticated;

-- Deletes security events older than p_max_age.
create or replace function public.purge_security_events(p_max_age interval default interval '180 days')
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count bigint;
begin
  if p_max_age is null or p_max_age < interval '1 day' then
    raise exception 'VAULT_PURGE_INVALID_AGE' using errcode = '22023';
  end if;
  delete from public.security_events e where e.at < now() - p_max_age;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.purge_security_events(interval) from public, anon, authenticated;
grant execute on function public.purge_security_events(interval) to service_role;

-- ---------------------------------------------------------------------------
-- Session RPCs (caller's own sessions only)
-- ---------------------------------------------------------------------------
create or replace function public.list_my_sessions()
returns table (
  id uuid,
  created_at timestamptz,
  last_active_at timestamptz,
  user_agent text,
  ip text,
  not_after timestamptz,
  is_current boolean
)
language plpgsql
stable
security definer
set search_path = ''
set timezone = 'UTC'
as $$
declare
  v_uid uuid := auth.uid();
  v_current uuid := public.vault_request_session_id();
begin
  if v_uid is null then
    raise exception 'VAULT_NOT_AUTHENTICATED' using errcode = '42501';
  end if;
  if not public.vault_session_active() then
    raise exception 'VAULT_SESSION_REVOKED' using errcode = '42501';
  end if;
  return query
  select
    s.id,
    s.created_at::timestamptz,
    coalesce(s.refreshed_at::timestamp at time zone 'UTC', s.updated_at::timestamptz, s.created_at::timestamptz),
    nullif(left(s.user_agent, 256), ''),
    case
      when s.ip is null then null
      when family(s.ip) = 4 then regexp_replace(host(s.ip), '\.[0-9]+$', '.x')
      when host(s.ip) ~ '^::ffff:[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$'
        then regexp_replace(substr(host(s.ip), 8), '\.[0-9]+$', '.x')
      else host(network(set_masklen(s.ip, 48))) || '/48'
    end,
    s.not_after::timestamptz,
    s.id = v_current
  from auth.sessions s
  where s.user_id = v_uid
    and (s.not_after is null or s.not_after > now())
  order by (s.id = v_current) desc,
           coalesce(s.refreshed_at::timestamp at time zone 'UTC', s.updated_at::timestamptz, s.created_at::timestamptz) desc nulls last;
end;
$$;
revoke all on function public.list_my_sessions() from public, anon, authenticated, service_role;
grant execute on function public.list_my_sessions() to authenticated;

-- Deleting a session cascades to its refresh tokens, so it can never be refreshed again, and
-- vault_session_active() rejects its access tokens immediately.
create or replace function public.revoke_my_session(p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'VAULT_NOT_AUTHENTICATED' using errcode = '42501';
  end if;
  if not public.vault_session_active() then
    raise exception 'VAULT_SESSION_REVOKED' using errcode = '42501';
  end if;
  if p_session_id is null then
    return false;
  end if;
  delete from auth.sessions s where s.id = p_session_id and s.user_id = v_uid;
  if not found then
    return false;
  end if;
  update public.devices d set trusted = false
  where d.user_id = v_uid and d.session_id = p_session_id and d.trusted;
  insert into public.security_events (user_id, kind, session_id)
  values (v_uid, 'session_revoked', p_session_id);
  return true;
end;
$$;
revoke all on function public.revoke_my_session(uuid) from public, anon, authenticated, service_role;
grant execute on function public.revoke_my_session(uuid) to authenticated;

create or replace function public.revoke_my_other_sessions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_current uuid := public.vault_request_session_id();
  v_revoked uuid[];
begin
  if v_uid is null then
    raise exception 'VAULT_NOT_AUTHENTICATED' using errcode = '42501';
  end if;
  if not public.vault_session_active() then
    raise exception 'VAULT_SESSION_REVOKED' using errcode = '42501';
  end if;
  with gone as (
    delete from auth.sessions s where s.user_id = v_uid and s.id <> v_current returning s.id
  )
  select coalesce(array_agg(gone.id), '{}') into v_revoked from gone;
  update public.devices d set trusted = false
  where d.user_id = v_uid and d.session_id = any (v_revoked) and d.trusted;
  insert into public.security_events (user_id, kind, session_id)
  values (v_uid, 'other_sessions_revoked', v_current);
  return cardinality(v_revoked);
end;
$$;
revoke all on function public.revoke_my_other_sessions() from public, anon, authenticated, service_role;
grant execute on function public.revoke_my_other_sessions() to authenticated;

create or replace function public.revoke_all_my_sessions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_current uuid := public.vault_request_session_id();
  v_revoked uuid[];
begin
  if v_uid is null then
    raise exception 'VAULT_NOT_AUTHENTICATED' using errcode = '42501';
  end if;
  if not public.vault_session_active() then
    raise exception 'VAULT_SESSION_REVOKED' using errcode = '42501';
  end if;
  with gone as (
    delete from auth.sessions s where s.user_id = v_uid returning s.id
  )
  select coalesce(array_agg(gone.id), '{}') into v_revoked from gone;
  update public.devices d set trusted = false
  where d.user_id = v_uid and d.session_id = any (v_revoked) and d.trusted;
  insert into public.security_events (user_id, kind, session_id)
  values (v_uid, 'all_sessions_revoked', v_current);
  return cardinality(v_revoked);
end;
$$;
revoke all on function public.revoke_all_my_sessions() from public, anon, authenticated, service_role;
grant execute on function public.revoke_all_my_sessions() to authenticated;

-- Defense in depth for everything created above.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon, authenticated;
grant usage, select on all sequences in schema public to service_role;
revoke all on all functions in schema public from anon;
