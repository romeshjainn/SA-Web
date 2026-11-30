-- Single-user Vault: exactly one owner account, reached with a password only.
--
-- auth.users keeps the bcrypt password hash and issues sessions, but the account behind them is an
-- internal identity with a random address nobody has to know or type. vault_owner is the one row that
-- names it. The triggers below make the database, not the app, the authority on three rules:
--   1. no second account can ever be created, even through the public sign-up endpoint
--   2. password_set_at is stamped in the transaction that writes the password, so the INITIAL_PASSWORD
--      environment variable stops working the moment a real password exists
--   3. every password change deletes all sessions and untrusts all devices in that same transaction

create table if not exists public.vault_owner (
  singleton boolean primary key default true,
  login_email text not null default ('owner-' || gen_random_uuid() || '@vault.invalid'),
  user_id uuid unique references auth.users (id) on delete cascade,
  password_set_at timestamptz,
  created_at timestamptz not null default now(),
  constraint vault_owner_singleton_check check (singleton),
  constraint vault_owner_login_email_check check (
    login_email = lower(login_email) and char_length(login_email) between 3 and 254
  )
);

alter table public.vault_owner enable row level security;
revoke all on table public.vault_owner from public, anon, authenticated, service_role;
grant select on table public.vault_owner to service_role;
grant insert (singleton) on table public.vault_owner to service_role;

-- An installation that already has exactly one account keeps it, with all of its data. Its old
-- password is replaced during setup.
insert into public.vault_owner (login_email, user_id)
select lower(u.email), u.id
from auth.users u
where u.email is not null and (select count(*) from auth.users) = 1
on conflict (singleton) do nothing;

create or replace function public.vault_guard_owner_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not exists (
      select 1 from public.vault_owner o where o.user_id is null and o.login_email = lower(new.email)
    ) then
      raise exception 'VAULT_SINGLE_USER' using errcode = '42501';
    end if;
  else
    raise exception 'VAULT_OWNER_IDENTITY_FIXED' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.vault_guard_owner_account() from public, anon, authenticated, service_role;

create or replace function public.vault_owner_password_written()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.vault_owner o
    set user_id = new.id,
        password_set_at = case when coalesce(new.encrypted_password, '') <> '' then now() end
    where o.user_id is null and o.login_email = lower(new.email);
    return null;
  end if;
  update public.vault_owner o set password_set_at = now() where o.user_id = new.id;
  delete from auth.sessions s where s.user_id = new.id;
  update public.devices d
  set trusted = false, revoked_at = now()
  where d.user_id = new.id and d.revoked_at is null;
  return null;
end;
$$;
revoke all on function public.vault_owner_password_written() from public, anon, authenticated, service_role;

drop trigger if exists vault_guard_owner_insert on auth.users;
create trigger vault_guard_owner_insert
  before insert on auth.users
  for each row execute function public.vault_guard_owner_account();

drop trigger if exists vault_guard_owner_email on auth.users;
create trigger vault_guard_owner_email
  before update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.vault_guard_owner_account();

drop trigger if exists vault_owner_created on auth.users;
create trigger vault_owner_created
  after insert on auth.users
  for each row execute function public.vault_owner_password_written();

drop trigger if exists vault_owner_password_changed on auth.users;
create trigger vault_owner_password_changed
  after update of encrypted_password on auth.users
  for each row
  when (old.encrypted_password is distinct from new.encrypted_password)
  execute function public.vault_owner_password_written();
