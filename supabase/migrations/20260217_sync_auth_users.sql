-- Keep public.users in sync with auth.users so signup always creates profile rows.
-- Run this once in Supabase SQL Editor (safe to re-run).

begin;

do $$
begin
  if to_regclass('public.users') is null then
    raise exception 'public.users table is missing. Run full_platform_schema.sql first.';
  end if;
end $$;

drop trigger if exists on_auth_user_sync on auth.users;

create or replace function public.sync_auth_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  resolved_email text;
  resolved_name text;
begin
  resolved_email := coalesce(nullif(trim(new.email), ''), new.id::text || '@wellstreak.local');
  resolved_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    split_part(resolved_email, '@', 1),
    'Workspace Owner'
  );

  insert into public.users (id, email, full_name, role, created_at)
  values (new.id, resolved_email, resolved_name, 'owner', now())
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = case
      when public.users.full_name is null or length(trim(public.users.full_name)) = 0 then excluded.full_name
      else public.users.full_name
    end,
    created_at = coalesce(public.users.created_at, excluded.created_at);

  return new;
end;
$$;

create trigger on_auth_user_sync
after insert or update of email, raw_user_meta_data on auth.users
for each row
execute function public.sync_auth_user_profile();

insert into public.users (id, email, full_name, role, created_at)
select
  au.id,
  coalesce(nullif(trim(au.email), ''), au.id::text || '@wellstreak.local') as email,
  coalesce(
    nullif(trim(au.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(au.raw_user_meta_data->>'name'), ''),
    split_part(coalesce(nullif(trim(au.email), ''), au.id::text || '@wellstreak.local'), '@', 1),
    'Workspace Owner'
  ) as full_name,
  'owner' as role,
  coalesce(au.created_at, now()) as created_at
from auth.users au
on conflict (id) do update
set
  email = excluded.email,
  full_name = case
    when public.users.full_name is null or length(trim(public.users.full_name)) = 0 then excluded.full_name
    else public.users.full_name
  end,
  created_at = coalesce(public.users.created_at, excluded.created_at);

commit;

