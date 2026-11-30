-- Vault core: keyring, encrypted items, item revisions, optimistic-concurrency upsert RPC.
-- The server only ever stores ciphertext envelopes ({ v: 1, iv, ct }) plus minimal metadata.

-- Global change sequence shared by every synced table (vault_items, attachments).
create sequence if not exists public.vault_change_seq as bigint;
revoke all on sequence public.vault_change_seq from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- vault_keyring
-- ---------------------------------------------------------------------------
create table public.vault_keyring (
  user_id uuid primary key references auth.users (id) on delete cascade,
  kdf jsonb not null,
  wrapped_key jsonb not null,
  wrapped_key_recovery jsonb,
  key_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vault_keyring_key_version_check check (key_version >= 1),
  constraint vault_keyring_kdf_check check (coalesce((
    jsonb_typeof(kdf) = 'object'
    and kdf ->> 'alg' = 'argon2id'
    and kdf -> 'v' = '19'::jsonb
    and case when jsonb_typeof(kdf -> 'memoryKiB') = 'number'
      then (kdf ->> 'memoryKiB')::numeric between 19456 and 4194304 else false end
    and case when jsonb_typeof(kdf -> 'iterations') = 'number'
      then (kdf ->> 'iterations')::numeric between 2 and 64 else false end
    and case when jsonb_typeof(kdf -> 'parallelism') = 'number'
      then (kdf ->> 'parallelism')::numeric between 1 and 16 else false end
    and jsonb_typeof(kdf -> 'salt') = 'string'
    and char_length(kdf ->> 'salt') between 16 and 256
  ), false)),
  constraint vault_keyring_wrapped_key_check check (coalesce((
    jsonb_typeof(wrapped_key) = 'object'
    and wrapped_key -> 'v' = '1'::jsonb
    and jsonb_typeof(wrapped_key -> 'iv') = 'string'
    and jsonb_typeof(wrapped_key -> 'ct') = 'string'
    and octet_length(wrapped_key::text) <= 4096
  ), false)),
  constraint vault_keyring_wrapped_key_recovery_check check (coalesce((
    wrapped_key_recovery is null or (
      jsonb_typeof(wrapped_key_recovery) = 'object'
      and wrapped_key_recovery -> 'v' = '1'::jsonb
      and jsonb_typeof(wrapped_key_recovery -> 'iv') = 'string'
      and jsonb_typeof(wrapped_key_recovery -> 'ct') = 'string'
      and octet_length(wrapped_key_recovery::text) <= 4096
    )
  ), false))
);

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
  else
    new.created_at := now();
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.vault_keyring_before_write() from public, anon, authenticated;

create trigger vault_keyring_before_write
  before insert or update on public.vault_keyring
  for each row execute function public.vault_keyring_before_write();

alter table public.vault_keyring enable row level security;

create policy vault_keyring_select_own on public.vault_keyring
  for select to authenticated using (user_id = (select auth.uid()));
create policy vault_keyring_insert_own on public.vault_keyring
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy vault_keyring_update_own on public.vault_keyring
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on table public.vault_keyring from public, anon, authenticated;
grant select on table public.vault_keyring to authenticated;
grant insert (user_id, kdf, wrapped_key, wrapped_key_recovery, key_version)
  on table public.vault_keyring to authenticated;
grant update (user_id, kdf, wrapped_key, wrapped_key_recovery, key_version)
  on table public.vault_keyring to authenticated;
grant select, insert, update, delete on table public.vault_keyring to service_role;

-- ---------------------------------------------------------------------------
-- vault_items
-- ---------------------------------------------------------------------------
create table public.vault_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null,
  collection text not null,
  envelope jsonb,
  revision integer not null default 1,
  deleted boolean not null default false,
  key_version integer not null default 1,
  client_updated_at timestamptz,
  updated_at timestamptz not null default now(),
  seq bigint not null,
  primary key (user_id, id),
  constraint vault_items_id_check check (char_length(id) between 1 and 64),
  constraint vault_items_collection_check check (collection in (
    'documents', 'vehicles', 'bankAccounts', 'debitCards', 'creditCards', 'credentials',
    'contacts', 'notes', 'shares', 'profile', 'preferences'
  )),
  constraint vault_items_revision_check check (revision >= 1),
  constraint vault_items_key_version_check check (key_version >= 1),
  constraint vault_items_envelope_check check (coalesce((
    (deleted and envelope is null)
    or (
      not deleted
      and envelope is not null
      and jsonb_typeof(envelope) = 'object'
      and envelope -> 'v' = '1'::jsonb
      and jsonb_typeof(envelope -> 'iv') = 'string'
      and jsonb_typeof(envelope -> 'ct') = 'string'
      and octet_length(envelope::text) <= 2097152
    )
  ), false))
);

create index vault_items_user_seq_idx on public.vault_items (user_id, seq);
create unique index vault_items_seq_key on public.vault_items (seq);

-- Server-owned metadata: revision, seq, updated_at. Runs as definer so callers never need
-- privileges on the change sequence.
create or replace function public.vault_items_before_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.user_id is distinct from old.user_id or new.id is distinct from old.id then
      raise exception 'VAULT_IMMUTABLE_COLUMN' using errcode = '22023';
    end if;
    if new.collection is distinct from old.collection then
      raise exception 'VAULT_COLLECTION_MISMATCH' using errcode = '22023';
    end if;
    new.revision := old.revision + 1;
  else
    new.revision := 1;
  end if;
  if new.deleted then
    new.envelope := null;
  end if;
  new.seq := nextval('public.vault_change_seq');
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.vault_items_before_write() from public, anon, authenticated;

create trigger vault_items_before_write
  before insert or update on public.vault_items
  for each row execute function public.vault_items_before_write();

-- ---------------------------------------------------------------------------
-- vault_item_revisions (previous versions, last 20 kept per item)
-- ---------------------------------------------------------------------------
create table public.vault_item_revisions (
  user_id uuid not null,
  item_id text not null,
  revision integer not null,
  envelope jsonb,
  deleted boolean not null,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id, revision),
  foreign key (user_id, item_id) references public.vault_items (user_id, id) on delete cascade
);

create index vault_item_revisions_created_at_idx on public.vault_item_revisions (created_at);

create or replace function public.vault_items_after_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.vault_item_revisions (user_id, item_id, revision, envelope, deleted)
  values (old.user_id, old.id, old.revision, old.envelope, old.deleted)
  on conflict (user_id, item_id, revision) do nothing;

  delete from public.vault_item_revisions r
  where r.user_id = old.user_id
    and r.item_id = old.id
    and r.revision <= (
      select k.revision
      from public.vault_item_revisions k
      where k.user_id = old.user_id and k.item_id = old.id
      order by k.revision desc
      offset 20
      limit 1
    );
  return null;
end;
$$;
revoke all on function public.vault_items_after_update() from public, anon, authenticated;

create trigger vault_items_after_update
  after update on public.vault_items
  for each row
  when (old.envelope is distinct from new.envelope or old.deleted is distinct from new.deleted)
  execute function public.vault_items_after_update();

alter table public.vault_items enable row level security;
alter table public.vault_item_revisions enable row level security;

create policy vault_items_select_own on public.vault_items
  for select to authenticated using (user_id = (select auth.uid()));
create policy vault_items_insert_own on public.vault_items
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy vault_items_update_own on public.vault_items
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy vault_item_revisions_select_own on public.vault_item_revisions
  for select to authenticated using (user_id = (select auth.uid()));

-- Items are never hard-deleted by clients: deletion is a tombstone (deleted = true).
revoke all on table public.vault_items from public, anon, authenticated;
grant select on table public.vault_items to authenticated;
grant insert (user_id, id, collection, envelope, deleted, key_version, client_updated_at)
  on table public.vault_items to authenticated;
grant update (envelope, deleted, key_version, client_updated_at)
  on table public.vault_items to authenticated;
grant select, insert, update, delete on table public.vault_items to service_role;

revoke all on table public.vault_item_revisions from public, anon, authenticated;
grant select on table public.vault_item_revisions to authenticated;
grant select, delete on table public.vault_item_revisions to service_role;

-- ---------------------------------------------------------------------------
-- vault_upsert_item: optimistic-concurrency write path (SECURITY INVOKER, RLS applies)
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

-- Realtime change feed for sync (RLS still applies to subscribers).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'vault_items'
     ) then
    alter publication supabase_realtime add table public.vault_items;
  end if;
end;
$$;
