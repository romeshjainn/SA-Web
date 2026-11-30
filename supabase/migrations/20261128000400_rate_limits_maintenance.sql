-- Fixed-window rate limiting (service role only) and retention/purge jobs.

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  count integer not null default 0,
  constraint rate_limits_key_check check (char_length(key) between 1 and 256),
  constraint rate_limits_count_check check (count >= 0)
);

create index rate_limits_window_start_idx on public.rate_limits (window_start);

alter table public.rate_limits enable row level security;

revoke all on table public.rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.rate_limits to service_role;

-- Returns true when the call identified by p_key is within p_max calls per window.
create or replace function public.check_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_key is null or char_length(p_key) not between 1 and 256 then
    raise exception 'VAULT_RATE_LIMIT_INVALID_KEY' using errcode = '22023';
  end if;
  if p_max is null or p_max < 1 or p_window_seconds is null or p_window_seconds < 1 then
    raise exception 'VAULT_RATE_LIMIT_INVALID_ARGS' using errcode = '22023';
  end if;

  insert into public.rate_limits as r (key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update
    set window_start = case
          when r.window_start <= now() - make_interval(secs => p_window_seconds) then now()
          else r.window_start
        end,
        count = case
          when r.window_start <= now() - make_interval(secs => p_window_seconds) then 1
          else least(r.count, 2147483646) + 1
        end
  returning r.count into v_count;

  return v_count <= p_max;
end;
$$;
revoke all on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

-- Deletes shares that are revoked, expired or out of views for longer than p_grace and returns
-- them so the caller can remove their storage objects (shares/<user_id>/<share_id>/...).
-- Access log rows cascade.
create or replace function public.purge_expired_shares(
  p_grace interval default interval '0 seconds',
  p_limit integer default 1000
)
returns table (share_id uuid, user_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  with doomed as (
    select s.id
    from public.shares s
    where s.expires_at < now() - p_grace
       or s.revoked_at < now() - p_grace
       or (s.max_views is not null and s.view_count >= s.max_views and s.created_at < now() - p_grace)
    order by s.expires_at
    limit greatest(coalesce(p_limit, 1000), 1)
    for update skip locked
  )
  delete from public.shares s
  using doomed d
  where s.id = d.id
  returning s.id, s.user_id;
end;
$$;
revoke all on function public.purge_expired_shares(interval, integer) from public, anon, authenticated;
grant execute on function public.purge_expired_shares(interval, integer) to service_role;

-- Deletes item revisions older than p_max_age (the per-item cap of 20 is enforced on write).
create or replace function public.purge_old_revisions(p_max_age interval default interval '90 days')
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
  delete from public.vault_item_revisions r where r.created_at < now() - p_max_age;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.purge_old_revisions(interval) from public, anon, authenticated;
grant execute on function public.purge_old_revisions(interval) to service_role;

-- Deletes rate-limit windows that ended more than p_older_than ago.
create or replace function public.purge_rate_limits(p_older_than interval default interval '1 day')
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count bigint;
begin
  delete from public.rate_limits r where r.window_start < now() - coalesce(p_older_than, interval '1 day');
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke all on function public.purge_rate_limits(interval) from public, anon, authenticated;
grant execute on function public.purge_rate_limits(interval) to service_role;

-- Defense in depth: the anon role never gets anything in public, now or for future objects.
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon, authenticated;
grant usage, select on all sequences in schema public to service_role;
revoke all on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke all on functions from anon;
