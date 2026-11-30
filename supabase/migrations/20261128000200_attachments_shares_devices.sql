-- Attachments metadata (+ per-user quota), shares, share access log, devices.

-- ---------------------------------------------------------------------------
-- attachments
-- ---------------------------------------------------------------------------
create table public.attachments (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  item_id text,
  size_bytes bigint not null,
  sha256 text not null,
  wrapped_key jsonb not null,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  seq bigint not null,
  constraint attachments_item_id_check check (item_id is null or char_length(item_id) between 1 and 64),
  constraint attachments_size_bytes_check check (size_bytes > 0 and size_bytes <= 26214400),
  constraint attachments_sha256_check check (sha256 ~ '^[0-9a-f]{64}$'),
  constraint attachments_wrapped_key_check check (coalesce((
    jsonb_typeof(wrapped_key) = 'object'
    and wrapped_key -> 'v' = '1'::jsonb
    and jsonb_typeof(wrapped_key -> 'iv') = 'string'
    and jsonb_typeof(wrapped_key -> 'ct') = 'string'
    and octet_length(wrapped_key::text) <= 4096
  ), false))
);

create index attachments_user_seq_idx on public.attachments (user_id, seq);
create index attachments_user_item_idx on public.attachments (user_id, item_id);
create unique index attachments_seq_key on public.attachments (seq);

create or replace function public.attachments_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_used bigint;
begin
  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id
       or new.user_id is distinct from old.user_id
       or new.size_bytes is distinct from old.size_bytes
       or new.sha256 is distinct from old.sha256 then
      raise exception 'VAULT_IMMUTABLE_COLUMN' using errcode = '22023';
    end if;
    if old.deleted and not new.deleted then
      raise exception 'VAULT_ATTACHMENT_DELETED' using errcode = '22023';
    end if;
    new.created_at := old.created_at;
  else
    new.created_at := now();
  end if;

  if not new.deleted and (tg_op = 'INSERT' or old.deleted) then
    -- Serialize quota checks per user so concurrent uploads cannot both slip under the limit.
    perform pg_advisory_xact_lock(hashtextextended('vault_quota:' || new.user_id::text, 0));
    select coalesce(sum(a.size_bytes), 0) into v_used
    from public.attachments a
    where a.user_id = new.user_id and not a.deleted and a.id <> new.id;
    if v_used + new.size_bytes > 1073741824 then
      raise exception 'VAULT_QUOTA_EXCEEDED' using errcode = 'P0001';
    end if;
  end if;

  new.seq := nextval('public.vault_change_seq');
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.attachments_before_write() from public, anon, authenticated;

create trigger attachments_before_write
  before insert or update on public.attachments
  for each row execute function public.attachments_before_write();

alter table public.attachments enable row level security;

create policy attachments_select_own on public.attachments
  for select to authenticated using (user_id = (select auth.uid()));
create policy attachments_insert_own on public.attachments
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy attachments_update_own on public.attachments
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy attachments_delete_own on public.attachments
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on table public.attachments from public, anon, authenticated;
grant select, delete on table public.attachments to authenticated;
grant insert (id, user_id, item_id, size_bytes, sha256, wrapped_key, deleted)
  on table public.attachments to authenticated;
grant update (item_id, wrapped_key, deleted) on table public.attachments to authenticated;
grant select, insert, update, delete on table public.attachments to service_role;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'attachments'
     ) then
    alter publication supabase_realtime add table public.attachments;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- shares
-- ---------------------------------------------------------------------------
create table public.shares (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  token_hash text not null unique,
  password_hash text,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  allow_download boolean not null default false,
  max_views integer,
  view_count integer not null default 0,
  created_at timestamptz not null default now(),
  constraint shares_token_hash_check check (char_length(token_hash) between 32 and 128),
  constraint shares_password_hash_check check (
    password_hash is null or char_length(password_hash) between 16 and 512
  ),
  constraint shares_max_views_check check (max_views is null or max_views between 1 and 10000),
  constraint shares_view_count_check check (view_count >= 0),
  constraint shares_expiry_check check (
    expires_at > created_at and expires_at <= created_at + interval '366 days'
  )
);

create index shares_user_created_idx on public.shares (user_id, created_at desc);
create index shares_expires_at_idx on public.shares (expires_at);

create or replace function public.shares_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.view_count := 0;
    new.revoked_at := null;
    if new.expires_at <= new.created_at then
      raise exception 'VAULT_SHARE_EXPIRY_INVALID' using errcode = '22023';
    end if;
    return new;
  end if;

  if new.id is distinct from old.id
     or new.user_id is distinct from old.user_id
     or new.token_hash is distinct from old.token_hash
     or new.created_at is distinct from old.created_at then
    raise exception 'VAULT_IMMUTABLE_COLUMN' using errcode = '22023';
  end if;
  if old.revoked_at is not null and new.revoked_at is distinct from old.revoked_at then
    raise exception 'VAULT_SHARE_ALREADY_REVOKED' using errcode = '22023';
  end if;
  if old.revoked_at is null and new.revoked_at is not null then
    new.revoked_at := now();
  end if;
  return new;
end;
$$;
revoke all on function public.shares_before_write() from public, anon, authenticated;

create trigger shares_before_write
  before insert or update on public.shares
  for each row execute function public.shares_before_write();

alter table public.shares enable row level security;

create policy shares_select_own on public.shares
  for select to authenticated using (user_id = (select auth.uid()));
create policy shares_insert_own on public.shares
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy shares_update_own on public.shares
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy shares_delete_own on public.shares
  for delete to authenticated using (user_id = (select auth.uid()));

-- Owners may only revoke (column-level grant); view counting is service-role only.
revoke all on table public.shares from public, anon, authenticated;
grant select, delete on table public.shares to authenticated;
grant insert (id, user_id, token_hash, password_hash, expires_at, allow_download, max_views)
  on table public.shares to authenticated;
grant update (revoked_at) on table public.shares to authenticated;
grant select, insert, update, delete on table public.shares to service_role;

-- Atomically counts one view of an active share. Returns false when the share is revoked,
-- expired, exhausted or unknown.
create or replace function public.share_register_view(p_share_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.shares s
  set view_count = s.view_count + 1
  where s.id = p_share_id
    and s.revoked_at is null
    and s.expires_at > now()
    and (s.max_views is null or s.view_count < s.max_views);
  return found;
end;
$$;
revoke all on function public.share_register_view(uuid) from public, anon, authenticated;
grant execute on function public.share_register_view(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- share_access_log
-- ---------------------------------------------------------------------------
create table public.share_access_log (
  id bigint generated always as identity primary key,
  share_id uuid not null references public.shares (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  action text not null,
  device text,
  at timestamptz not null default now(),
  constraint share_access_log_action_check check (action in (
    'viewed', 'downloaded', 'denied_password', 'denied_expired', 'denied_revoked'
  )),
  constraint share_access_log_device_check check (device is null or char_length(device) <= 64)
);

create index share_access_log_share_at_idx on public.share_access_log (share_id, at desc);
create index share_access_log_user_at_idx on public.share_access_log (user_id, at desc);

-- The owner is always derived from the share, never trusted from the caller.
create or replace function public.share_access_log_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select s.user_id into new.user_id from public.shares s where s.id = new.share_id;
  if new.user_id is null then
    raise exception 'VAULT_SHARE_NOT_FOUND' using errcode = '23503';
  end if;
  new.at := now();
  return new;
end;
$$;
revoke all on function public.share_access_log_before_insert() from public, anon, authenticated;

create trigger share_access_log_before_insert
  before insert on public.share_access_log
  for each row execute function public.share_access_log_before_insert();

alter table public.share_access_log enable row level security;

create policy share_access_log_select_own on public.share_access_log
  for select to authenticated using (user_id = (select auth.uid()));

revoke all on table public.share_access_log from public, anon, authenticated;
grant select on table public.share_access_log to authenticated;
grant select, insert, delete on table public.share_access_log to service_role;

-- ---------------------------------------------------------------------------
-- devices
-- ---------------------------------------------------------------------------
create table public.devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  offline_enabled boolean not null default false,
  constraint devices_label_check check (char_length(label) between 1 and 64)
);

create index devices_user_idx on public.devices (user_id);

create or replace function public.devices_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.id is distinct from old.id or new.user_id is distinct from old.user_id then
      raise exception 'VAULT_IMMUTABLE_COLUMN' using errcode = '22023';
    end if;
    new.created_at := old.created_at;
  else
    new.created_at := now();
  end if;
  return new;
end;
$$;
revoke all on function public.devices_before_write() from public, anon, authenticated;

create trigger devices_before_write
  before insert or update on public.devices
  for each row execute function public.devices_before_write();

alter table public.devices enable row level security;

create policy devices_select_own on public.devices
  for select to authenticated using (user_id = (select auth.uid()));
create policy devices_insert_own on public.devices
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy devices_update_own on public.devices
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy devices_delete_own on public.devices
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on table public.devices from public, anon, authenticated;
grant select, delete on table public.devices to authenticated;
grant insert (id, user_id, label, last_seen_at, offline_enabled) on table public.devices to authenticated;
grant update (id, user_id, label, last_seen_at, offline_enabled) on table public.devices to authenticated;
grant select, insert, update, delete on table public.devices to service_role;
