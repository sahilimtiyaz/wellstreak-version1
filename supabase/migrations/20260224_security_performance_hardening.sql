-- WellStreak security/performance hardening
-- Fixes Supabase advisor warnings:
-- 1) mutable search_path on functions
-- 2) permissive/overlapping blog policies
-- 3) row-by-row auth function calls inside RLS policies

begin;

create or replace function public.sync_companies_legacy_fields()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.company_name := coalesce(new.company_name, new.name, 'Workspace');
  new.name := coalesce(new.name, new.company_name, 'Workspace');

  new.subscription_plan := coalesce(new.subscription_plan, new.plan_type, new.plan, 'single_monthly');
  new.plan_type := coalesce(new.plan_type, new.subscription_plan, 'single_monthly');
  new.plan := coalesce(new.plan, new.subscription_plan);

  new.trial_ends_at := coalesce(new.trial_ends_at, new.trial_end_at, new.trial_end);
  new.trial_end_at := coalesce(new.trial_end_at, new.trial_ends_at, new.trial_end);
  new.trial_end := coalesce(new.trial_end, new.trial_ends_at, new.trial_end_at);

  new.industry := coalesce(new.industry, 'Unknown');
  new.size := coalesce(new.size, '1-10');
  new.country := coalesce(new.country, 'IN');
  new.referral_discount_percent := coalesce(new.referral_discount_percent, 0);

  return new;
end;
$$;

create or replace function public.current_company_id()
returns uuid
language sql
stable
set search_path = public
as $$
  select u.company_id
  from public.users u
  where u.id = (select auth.uid())
  limit 1
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
set search_path = public
as $$
  select exists(
    select 1
    from public.users u
    where u.id = (select auth.uid())
      and u.role = 'super_admin'
  )
$$;

create index if not exists idx_users_id_role on public.users(id, role);

drop policy if exists "public_read_published_blog_posts" on public.blog_posts;
drop policy if exists "staff_manage_blog_posts" on public.blog_posts;
drop policy if exists "blog_posts_read_anon" on public.blog_posts;
drop policy if exists "blog_posts_read_authenticated" on public.blog_posts;
drop policy if exists "blog_posts_insert_staff" on public.blog_posts;
drop policy if exists "blog_posts_update_staff" on public.blog_posts;
drop policy if exists "blog_posts_delete_staff" on public.blog_posts;

create policy "blog_posts_read_anon"
on public.blog_posts
for select
to anon
using (publish_status = 'published');

create policy "blog_posts_read_authenticated"
on public.blog_posts
for select
to authenticated
using (
  publish_status = 'published'
  or exists (
    select 1
    from public.users u
    where u.id = (select auth.uid())
      and u.role in ('owner', 'admin', 'super_admin')
  )
  or public.is_super_admin()
);

create policy "blog_posts_insert_staff"
on public.blog_posts
for insert
to authenticated
with check (
  exists (
    select 1
    from public.users u
    where u.id = (select auth.uid())
      and u.role in ('owner', 'admin', 'super_admin')
  )
  or public.is_super_admin()
);

create policy "blog_posts_update_staff"
on public.blog_posts
for update
to authenticated
using (
  exists (
    select 1
    from public.users u
    where u.id = (select auth.uid())
      and u.role in ('owner', 'admin', 'super_admin')
  )
  or public.is_super_admin()
)
with check (
  exists (
    select 1
    from public.users u
    where u.id = (select auth.uid())
      and u.role in ('owner', 'admin', 'super_admin')
  )
  or public.is_super_admin()
);

create policy "blog_posts_delete_staff"
on public.blog_posts
for delete
to authenticated
using (
  exists (
    select 1
    from public.users u
    where u.id = (select auth.uid())
      and u.role in ('owner', 'admin', 'super_admin')
  )
  or public.is_super_admin()
);

drop policy if exists "tenant_users" on public.users;
create policy "tenant_users"
on public.users
for all
using (
  id = (select auth.uid())
  or company_id = (select public.current_company_id())
  or public.is_super_admin()
)
with check (
  id = (select auth.uid())
  or company_id = (select public.current_company_id())
  or public.is_super_admin()
);

drop policy if exists "tenant_onboarding_profiles" on public.onboarding_profiles;
create policy "tenant_onboarding_profiles"
on public.onboarding_profiles
for all
using (
  company_id = (select public.current_company_id())
  or user_id = (select auth.uid())
  or public.is_super_admin()
)
with check (
  company_id = (select public.current_company_id())
  or user_id = (select auth.uid())
  or public.is_super_admin()
);

commit;

