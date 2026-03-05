-- WellStreak Full Platform Schema (DESTRUCTIVE RESET)
-- Run this entire script in Supabase SQL Editor.
-- This drops existing public app tables and recreates everything required by the codebase.

begin;

create extension if not exists "pgcrypto";

drop table if exists public.referrals cascade;
drop table if exists public.support_tickets cascade;
drop table if exists public.subscriptions cascade;
drop table if exists public.conversations cascade;
drop table if exists public.integrations cascade;
drop table if exists public.employee_training cascade;
drop table if exists public.employees cascade;
drop table if exists public.onboarding_profiles cascade;
drop table if exists public.users cascade;
drop table if exists public.companies cascade;

drop trigger if exists on_auth_user_sync on auth.users;
drop function if exists public.sync_auth_user_profile cascade;
drop function if exists public.sync_companies_legacy_fields cascade;

create table public.companies (
  id uuid primary key default gen_random_uuid(),

  -- Canonical columns
  company_name text not null,
  industry text not null,
  size text not null,
  country text not null,
  subscription_plan text not null check (
    subscription_plan in (
      'single_monthly',
      'single_yearly',
      'team_monthly',
      'team_yearly',
      'trial'
    )
  ),
  trial_ends_at timestamptz,
  referral_code_applied text,
  coupon_code_applied text,
  referral_discount_percent numeric(5,2) not null default 0,
  created_at timestamptz not null default now(),

  -- Legacy compatibility columns (kept to avoid schema drift issues)
  name text not null,
  plan_type text not null check (
    plan_type in (
      'single_monthly',
      'single_yearly',
      'team_monthly',
      'team_yearly',
      'trial'
    )
  ),
  plan text,
  trial_end_at timestamptz,
  trial_end timestamptz
);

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

create trigger trg_sync_companies_legacy_fields
before insert or update on public.companies
for each row
execute function public.sync_companies_legacy_fields();

create table public.users (
  id uuid primary key,
  email text not null unique,
  full_name text not null,
  company_id uuid references public.companies(id) on delete set null,
  role text not null default 'owner' check (role in ('owner', 'admin', 'member')),
  referral_code text not null unique default ('WS' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  created_at timestamptz not null default now()
);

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

create table public.onboarding_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  goals text[] not null default '{}',
  referral_source text,
  referral_code text,
  coupon_code text,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  role text not null check (role in ('sales', 'support', 'hr')),
  tone text not null default 'professional',
  is_active boolean not null default true,
  allowed_actions text[] not null default '{}',
  escalation_rules text[] not null default '{}',
  platform_behavior_rules text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.employee_training (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  knowledge_type text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create table public.integrations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  platform text not null check (platform in ('webchat', 'whatsapp', 'instagram', 'facebook', 'telegram')),
  access_token text,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  unique(company_id, platform)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  employee_id uuid references public.employees(id) on delete set null,
  platform text not null,
  customer_identifier text not null,
  message text not null,
  sender text not null check (sender in ('user', 'ai')),
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  plan_type text not null check (plan_type in ('single_monthly', 'single_yearly', 'team_monthly', 'team_yearly', 'trial')),
  status text not null default 'trial' check (status in ('trial', 'pending', 'active', 'expired', 'cancelled', 'past_due')),
  razorpay_order_id text,
  razorpay_payment_id text,
  started_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referral_code text not null,
  referrer_user_id uuid not null references public.users(id) on delete cascade,
  referred_user_id uuid references public.users(id) on delete set null,
  referred_company_id uuid references public.companies(id) on delete set null,
  commission_percent numeric(5,2) not null default 10.00,
  commission_amount numeric(12,2) not null default 0,
  discount_percent numeric(5,2) not null default 5.00,
  status text not null default 'pending' check (status in ('pending', 'qualified', 'paid', 'rejected')),
  notes text,
  created_at timestamptz not null default now(),
  qualified_at timestamptz,
  paid_at timestamptz,
  unique (referred_company_id)
);

create index idx_users_company_id on public.users(company_id);
create index idx_users_referral_code on public.users(referral_code);
create index if not exists idx_users_id_role on public.users(id, role);

create index idx_onboarding_profiles_user_id on public.onboarding_profiles(user_id);
create index idx_onboarding_profiles_company_id on public.onboarding_profiles(company_id);

create index idx_employees_company_id on public.employees(company_id);
create index idx_employees_company_role_active on public.employees(company_id, role, is_active);

create index idx_employee_training_employee_id on public.employee_training(employee_id);

create index idx_integrations_company_id on public.integrations(company_id);

create index idx_conversations_company_id_created_at on public.conversations(company_id, created_at desc);
create index idx_conversations_company_customer on public.conversations(company_id, customer_identifier);

create index idx_subscriptions_company_id_created_at on public.subscriptions(company_id, created_at desc);
create index idx_subscriptions_order_id on public.subscriptions(razorpay_order_id);

create index idx_referrals_referrer_user_id on public.referrals(referrer_user_id);
create index idx_referrals_referred_company_id on public.referrals(referred_company_id);
create index idx_referrals_referral_code on public.referrals(referral_code);

alter table public.companies enable row level security;
alter table public.users enable row level security;
alter table public.onboarding_profiles enable row level security;
alter table public.employees enable row level security;
alter table public.employee_training enable row level security;
alter table public.integrations enable row level security;
alter table public.conversations enable row level security;
alter table public.subscriptions enable row level security;
alter table public.referrals enable row level security;

drop policy if exists "allow_all_companies" on public.companies;
drop policy if exists "allow_all_users" on public.users;
drop policy if exists "allow_all_onboarding_profiles" on public.onboarding_profiles;
drop policy if exists "allow_all_employees" on public.employees;
drop policy if exists "allow_all_employee_training" on public.employee_training;
drop policy if exists "allow_all_integrations" on public.integrations;
drop policy if exists "allow_all_conversations" on public.conversations;
drop policy if exists "allow_all_subscriptions" on public.subscriptions;
drop policy if exists "allow_all_referrals" on public.referrals;

create policy "allow_all_companies" on public.companies for all using (true) with check (true);
create policy "allow_all_users" on public.users for all using (true) with check (true);
create policy "allow_all_onboarding_profiles" on public.onboarding_profiles for all using (true) with check (true);
create policy "allow_all_employees" on public.employees for all using (true) with check (true);
create policy "allow_all_employee_training" on public.employee_training for all using (true) with check (true);
create policy "allow_all_integrations" on public.integrations for all using (true) with check (true);
create policy "allow_all_conversations" on public.conversations for all using (true) with check (true);
create policy "allow_all_subscriptions" on public.subscriptions for all using (true) with check (true);
create policy "allow_all_referrals" on public.referrals for all using (true) with check (true);

grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables in schema public to anon, authenticated, service_role;
grant all privileges on all sequences in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all privileges on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all privileges on sequences to anon, authenticated, service_role;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'conversations'
    ) then
      execute 'alter publication supabase_realtime add table public.conversations';
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'employees'
    ) then
      execute 'alter publication supabase_realtime add table public.employees';
    end if;
  end if;
end $$;

commit;

-- Helper functions required by RLS policies.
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

-- Blog SEO engine
begin;

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text not null,
  primary_keyword text not null,
  secondary_keywords text[] not null default '{}',
  word_count integer not null default 0,
  seo_score integer not null default 70,
  publish_status text not null default 'draft' check (publish_status in ('draft', 'published', 'archived')),
  cluster_group text not null,
  seo_title text,
  seo_description text,
  canonical_url text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_blog_posts_cluster on public.blog_posts(cluster_group);
create index if not exists idx_blog_posts_publish_status on public.blog_posts(publish_status);
create index if not exists idx_blog_posts_seo_score on public.blog_posts(seo_score desc);
create index if not exists idx_blog_posts_keyword on public.blog_posts(primary_keyword);

alter table public.blog_posts enable row level security;

drop policy if exists "allow_all_blog_posts" on public.blog_posts;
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

grant all privileges on public.blog_posts to anon, authenticated, service_role;

commit;

-- Production security + AI router module extensions.
begin;

alter table if exists public.integrations add column if not exists token_expires_at timestamptz;
alter table if exists public.integrations add column if not exists metadata jsonb not null default '{}'::jsonb;

create table if not exists public.ai_model_preferences (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade unique,
  mode text not null default 'speed_optimized' check (mode in ('cost_optimized', 'speed_optimized', 'accuracy_optimized')),
  primary_provider text not null default 'openai' check (primary_provider in ('openai', 'gemini', 'groq', 'anthropic')),
  backup_provider text not null default 'anthropic' check (backup_provider in ('openai', 'gemini', 'groq', 'anthropic')),
  free_provider text not null default 'groq' check (free_provider in ('openai', 'gemini', 'groq', 'anthropic')),
  updated_by uuid references public.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  provider text not null,
  model text not null,
  mode text not null,
  status text not null check (status in ('success', 'failed')),
  prompt_tokens integer not null default 0,
  completion_tokens integer not null default 0,
  total_tokens integer not null default 0,
  estimated_cost_usd numeric(12,6) not null default 0,
  latency_ms integer not null default 0,
  attempts jsonb not null default '[]'::jsonb,
  error_message text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_model_preferences_company_id on public.ai_model_preferences(company_id);
create index if not exists idx_ai_usage_logs_company_created on public.ai_usage_logs(company_id, created_at desc);

alter table public.ai_model_preferences enable row level security;
alter table public.ai_usage_logs enable row level security;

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

drop policy if exists "allow_all_companies" on public.companies;
drop policy if exists "allow_all_users" on public.users;
drop policy if exists "allow_all_onboarding_profiles" on public.onboarding_profiles;
drop policy if exists "allow_all_employees" on public.employees;
drop policy if exists "allow_all_employee_training" on public.employee_training;
drop policy if exists "allow_all_integrations" on public.integrations;
drop policy if exists "allow_all_conversations" on public.conversations;
drop policy if exists "allow_all_subscriptions" on public.subscriptions;
drop policy if exists "allow_all_referrals" on public.referrals;

drop policy if exists "tenant_companies" on public.companies;
drop policy if exists "tenant_users" on public.users;
drop policy if exists "tenant_onboarding_profiles" on public.onboarding_profiles;
drop policy if exists "tenant_employees" on public.employees;
drop policy if exists "tenant_employee_training" on public.employee_training;
drop policy if exists "tenant_integrations" on public.integrations;
drop policy if exists "tenant_conversations" on public.conversations;
drop policy if exists "tenant_subscriptions" on public.subscriptions;
drop policy if exists "tenant_referrals" on public.referrals;
drop policy if exists "tenant_ai_model_preferences" on public.ai_model_preferences;
drop policy if exists "tenant_ai_usage_logs" on public.ai_usage_logs;

create policy "tenant_companies"
on public.companies
for all
using (id = public.current_company_id() or public.is_super_admin())
with check (id = public.current_company_id() or public.is_super_admin());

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

create policy "tenant_employees"
on public.employees
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_employee_training"
on public.employee_training
for all
using (
  exists (
    select 1
    from public.employees e
    where e.id = employee_training.employee_id
      and (e.company_id = public.current_company_id() or public.is_super_admin())
  )
)
with check (
  exists (
    select 1
    from public.employees e
    where e.id = employee_training.employee_id
      and (e.company_id = public.current_company_id() or public.is_super_admin())
  )
);

create policy "tenant_integrations"
on public.integrations
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_conversations"
on public.conversations
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_subscriptions"
on public.subscriptions
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_referrals"
on public.referrals
for all
using (
  exists (
    select 1
    from public.users u
    where u.id = referrals.referrer_user_id
      and (u.company_id = public.current_company_id() or public.is_super_admin())
  )
)
with check (
  exists (
    select 1
    from public.users u
    where u.id = referrals.referrer_user_id
      and (u.company_id = public.current_company_id() or public.is_super_admin())
  )
);

create policy "tenant_ai_model_preferences"
on public.ai_model_preferences
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_ai_usage_logs"
on public.ai_usage_logs
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

grant all privileges on public.ai_model_preferences, public.ai_usage_logs to anon, authenticated, service_role;

commit;

-- Enterprise module extensions (safe to run after base schema reset).
begin;

alter table public.users drop constraint if exists users_role_check;
alter table public.users
  add constraint users_role_check
  check (role in ('owner', 'admin', 'member', 'super_admin'));

alter table public.users add column if not exists mfa_enabled boolean not null default false;
alter table public.companies add column if not exists is_banned boolean not null default false;
alter table public.companies add column if not exists website text;
alter table public.companies add column if not exists referral_code_applied text;
alter table public.companies add column if not exists coupon_code_applied text;
alter table public.companies add column if not exists referral_discount_percent numeric(5,2) not null default 0;
alter table public.subscriptions add column if not exists trial_ends_at timestamptz;
alter table public.subscriptions add column if not exists next_billing_at timestamptz;
alter table public.subscriptions add column if not exists currency text not null default 'INR';
alter table public.subscriptions add column if not exists amount_paid numeric(12,2) not null default 0;
alter table public.subscriptions drop constraint if exists subscriptions_plan_type_check;
alter table public.subscriptions
  add constraint subscriptions_plan_type_check
  check (plan_type in ('single_monthly', 'single_yearly', 'team_monthly', 'team_yearly', 'trial'));
alter table public.onboarding_profiles add column if not exists referral_code text;
alter table public.onboarding_profiles add column if not exists coupon_code text;
alter table public.referrals add column if not exists referral_code text;
alter table public.referrals add column if not exists referred_user_id uuid references public.users(id) on delete set null;
alter table public.referrals add column if not exists commission_amount numeric(12,2) not null default 0;
alter table public.referrals add column if not exists discount_percent numeric(5,2) not null default 5.00;
alter table public.referrals add column if not exists notes text;
alter table public.referrals add column if not exists qualified_at timestamptz;
alter table public.referrals add column if not exists paid_at timestamptz;
alter table public.referrals drop constraint if exists referrals_status_check;
alter table public.referrals
  add constraint referrals_status_check
  check (status in ('pending', 'qualified', 'paid', 'rejected'));
create index if not exists idx_referrals_referral_code on public.referrals(referral_code);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'referrals_referred_company_id_key'
  ) then
    alter table public.referrals
      add constraint referrals_referred_company_id_key unique (referred_company_id);
  end if;
end $$;

create table if not exists public.ai_agents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  role_key text not null check (role_key in ('sales', 'support', 'hr', 'custom')),
  role_label text not null,
  display_name text not null,
  monthly_price numeric(12,2) not null default 2999,
  status text not null default 'online' check (status in ('online', 'offline', 'training', 'paused')),
  system_prompt text not null,
  behavior_rules jsonb not null default '{}'::jsonb,
  tone text not null default 'professional',
  is_active boolean not null default true,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_channels (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  agent_id uuid not null references public.ai_agents(id) on delete cascade,
  platform text not null check (platform in ('whatsapp', 'instagram', 'facebook', 'webchat', 'telegram')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(agent_id, platform)
);

create table if not exists public.agent_training_profiles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  agent_id uuid not null references public.ai_agents(id) on delete cascade unique,
  company_knowledge jsonb not null default '{}'::jsonb,
  faqs jsonb not null default '[]'::jsonb,
  uploaded_knowledge jsonb not null default '[]'::jsonb,
  instruction text,
  system_prompt text,
  behavior_rules jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.knowledge_assets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  agent_id uuid not null references public.ai_agents(id) on delete cascade,
  source_type text not null check (source_type in ('pdf', 'url', 'text')),
  source_ref text,
  title text,
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  invoice_no text not null unique,
  amount numeric(12,2) not null,
  currency text not null default 'INR',
  status text not null default 'paid' check (status in ('paid', 'pending', 'failed')),
  pdf_url text,
  metadata jsonb not null default '{}'::jsonb,
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.generated_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  report_type text not null,
  format text not null check (format in ('pdf', 'csv', 'excel', 'gsheet')),
  payload jsonb not null default '{}'::jsonb,
  download_url text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.team_members (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner', 'admin', 'member')),
  status text not null default 'invited' check (status in ('invited', 'active', 'revoked')),
  invited_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(company_id, email)
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  action text not null,
  resource text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.integration_webhooks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  platform text not null,
  verify_token text not null,
  signing_secret text,
  webhook_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references public.companies(id) on delete set null,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  category text not null default 'general' check (category in ('general', 'billing', 'technical', 'onboarding', 'integration')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_agents_company_id on public.ai_agents(company_id);
create index if not exists idx_agent_channels_company_platform on public.agent_channels(company_id, platform, is_active);
create index if not exists idx_agent_training_profiles_company on public.agent_training_profiles(company_id);
create index if not exists idx_knowledge_assets_agent on public.knowledge_assets(agent_id, created_at desc);
create index if not exists idx_invoices_company_created on public.invoices(company_id, created_at desc);
create index if not exists idx_generated_reports_company on public.generated_reports(company_id, created_at desc);
create index if not exists idx_team_members_company on public.team_members(company_id, status);
create index if not exists idx_audit_logs_company on public.audit_logs(company_id, created_at desc);
create index if not exists idx_integration_webhooks_company on public.integration_webhooks(company_id, platform);
create index if not exists idx_support_tickets_company on public.support_tickets(company_id, created_at desc);

alter table public.ai_agents enable row level security;
alter table public.agent_channels enable row level security;
alter table public.agent_training_profiles enable row level security;
alter table public.knowledge_assets enable row level security;
alter table public.invoices enable row level security;
alter table public.generated_reports enable row level security;
alter table public.team_members enable row level security;
alter table public.audit_logs enable row level security;
alter table public.integration_webhooks enable row level security;
alter table public.support_tickets enable row level security;

drop policy if exists "allow_all_ai_agents" on public.ai_agents;
drop policy if exists "allow_all_agent_channels" on public.agent_channels;
drop policy if exists "allow_all_agent_training_profiles" on public.agent_training_profiles;
drop policy if exists "allow_all_knowledge_assets" on public.knowledge_assets;
drop policy if exists "allow_all_invoices" on public.invoices;
drop policy if exists "allow_all_generated_reports" on public.generated_reports;
drop policy if exists "allow_all_team_members" on public.team_members;
drop policy if exists "allow_all_audit_logs" on public.audit_logs;
drop policy if exists "allow_all_integration_webhooks" on public.integration_webhooks;
drop policy if exists "allow_all_support_tickets" on public.support_tickets;
drop policy if exists "tenant_ai_agents" on public.ai_agents;
drop policy if exists "tenant_agent_channels" on public.agent_channels;
drop policy if exists "tenant_agent_training_profiles" on public.agent_training_profiles;
drop policy if exists "tenant_knowledge_assets" on public.knowledge_assets;
drop policy if exists "tenant_invoices" on public.invoices;
drop policy if exists "tenant_generated_reports" on public.generated_reports;
drop policy if exists "tenant_team_members" on public.team_members;
drop policy if exists "tenant_audit_logs" on public.audit_logs;
drop policy if exists "tenant_integration_webhooks" on public.integration_webhooks;
drop policy if exists "tenant_support_tickets" on public.support_tickets;

create policy "tenant_ai_agents"
on public.ai_agents
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_agent_channels"
on public.agent_channels
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_agent_training_profiles"
on public.agent_training_profiles
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_knowledge_assets"
on public.knowledge_assets
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_invoices"
on public.invoices
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_generated_reports"
on public.generated_reports
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_team_members"
on public.team_members
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_audit_logs"
on public.audit_logs
for all
using (
  company_id = public.current_company_id()
  or (company_id is null and public.is_super_admin())
  or public.is_super_admin()
)
with check (
  company_id = public.current_company_id()
  or (company_id is null and public.is_super_admin())
  or public.is_super_admin()
);

create policy "tenant_integration_webhooks"
on public.integration_webhooks
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_support_tickets"
on public.support_tickets
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

grant all privileges on public.ai_agents, public.agent_channels, public.agent_training_profiles, public.knowledge_assets,
  public.invoices, public.generated_reports, public.team_members, public.audit_logs, public.integration_webhooks, public.support_tickets
to anon, authenticated, service_role;

commit;
