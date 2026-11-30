-- Per-user storage caps enforced in the storage INSERT policies, plus an orphan listing the cleanup cron
-- uses to remove objects that never got (or lost) their attachments / shares row.

create or replace function public.vault_storage_has_room(p_bucket text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid text := auth.uid()::text;
  v_bytes bigint;
  v_count bigint;
  v_max_bytes bigint;
  v_max_count bigint;
begin
  if v_uid is null then
    return false;
  end if;
  if p_bucket = 'attachments' then
    v_max_bytes := 1140850688;
    v_max_count := 20000;
  elsif p_bucket = 'shares' then
    v_max_bytes := 1073741824;
    v_max_count := 2000;
  else
    return false;
  end if;

  select
    coalesce(sum(case when o.metadata ->> 'size' ~ '^[0-9]{1,15}$' then (o.metadata ->> 'size')::bigint else 0 end), 0),
    count(*)
  into v_bytes, v_count
  from storage.objects o
  where o.bucket_id = p_bucket
    and o.name like v_uid || '/%';

  return v_bytes < v_max_bytes and v_count < v_max_count;
end;
$$;
revoke all on function public.vault_storage_has_room(text) from public, anon, authenticated;
grant execute on function public.vault_storage_has_room(text) to authenticated;

drop policy if exists vault_attachments_insert_own on storage.objects;
drop policy if exists vault_shares_insert_own on storage.objects;

create policy vault_attachments_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'attachments'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and array_length(storage.foldername(name), 1) = 1
    and (select public.vault_session_active())
    and (select public.vault_storage_has_room('attachments'))
  );
create policy vault_shares_insert_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'shares'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
    and array_length(storage.foldername(name), 1) >= 2
    and (select public.vault_session_active())
    and (select public.vault_storage_has_room('shares'))
  );

-- Objects older than p_grace with no owning row: attachments/<user_id>/<attachment_id> without an
-- attachments row, shares/<user_id>/<share_id>/... without a shares row, or any path outside that layout.
create or replace function public.list_orphan_storage_objects(
  p_grace interval default interval '2 days',
  p_limit integer default 1000
)
returns table (bucket_id text, name text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_grace is null or p_grace < interval '1 hour' then
    raise exception 'VAULT_PURGE_INVALID_AGE' using errcode = '22023';
  end if;
  return query
  select o.bucket_id, o.name
  from storage.objects o
  where o.bucket_id in ('attachments', 'shares')
    and o.created_at < now() - p_grace
    and case o.bucket_id
      when 'attachments' then not exists (
        select 1 from public.attachments a
        where o.name = a.user_id::text || '/' || a.id::text
      )
      else not exists (
        select 1 from public.shares s
        where (storage.foldername(o.name))[1] = s.user_id::text
          and (storage.foldername(o.name))[2] = s.id::text
          and array_length(storage.foldername(o.name), 1) = 2
      )
    end
  order by o.created_at
  limit greatest(least(coalesce(p_limit, 1000), 1000), 1);
end;
$$;
revoke all on function public.list_orphan_storage_objects(interval, integer) from public, anon, authenticated;
grant execute on function public.list_orphan_storage_objects(interval, integer) to service_role;
