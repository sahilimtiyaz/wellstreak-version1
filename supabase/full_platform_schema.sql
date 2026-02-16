-- WellStreak Full Platform Schema (DESTRUCTIVE RESET)
-- Run this entire script in Supabase SQL Editor.
-- This drops existing public app tables and recreates everything required by the codebase.

begin;

create extension if not exists "pgcrypto";

drop table if exists public.referrals cascade;
drop table if exists public.subscriptions cascade;
drop table if exists public.conversations cascade;
drop table if exists public.integrations cascade;
drop table if exists public.employee_training cascade;
drop table if exists public.employees cascade;
drop table if exists public.onboarding_profiles cascade;
drop table if exists public.users cascade;
drop table if exists public.companies cascade;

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
  referral_code text unique,
  created_at timestamptz not null default now()
);

create table public.onboarding_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  goals text[] not null default '{}',
  referral_source text,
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
  plan_type text not null check (plan_type in ('single_monthly', 'single_yearly', 'team_monthly', 'team_yearly')),
  status text not null default 'trial' check (status in ('trial', 'pending', 'active', 'expired', 'cancelled', 'past_due')),
  razorpay_order_id text,
  razorpay_payment_id text,
  started_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_user_id uuid not null references public.users(id) on delete cascade,
  referred_company_id uuid references public.companies(id) on delete set null,
  commission_percent numeric(5,2) not null default 10.00,
  status text not null default 'pending' check (status in ('pending', 'paid', 'rejected')),
  created_at timestamptz not null default now()
);

create index idx_users_company_id on public.users(company_id);
create index idx_users_referral_code on public.users(referral_code);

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
