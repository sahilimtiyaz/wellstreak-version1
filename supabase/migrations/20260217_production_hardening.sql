-- WellStreak production hardening migration
-- Adds AI model preferences + usage logs and replaces permissive allow_all policies with tenant-aware RLS.

begin;

create extension if not exists "pgcrypto";

create or replace function public.current_company_id()
returns uuid
language sql
stable
as $$
  select u.company_id
  from public.users u
  where u.id = auth.uid()
  limit 1
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
as $$
  select exists(
    select 1
    from public.users u
    where u.id = auth.uid()
      and u.role = 'super_admin'
  )
$$;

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
create index if not exists idx_ai_usage_logs_company_status on public.ai_usage_logs(company_id, status, created_at desc);

alter table public.ai_model_preferences enable row level security;
alter table public.ai_usage_logs enable row level security;

-- Remove permissive policies from core tables.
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
using (id = auth.uid() or company_id = public.current_company_id() or public.is_super_admin())
with check (id = auth.uid() or company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_onboarding_profiles"
on public.onboarding_profiles
for all
using (company_id = public.current_company_id() or user_id = auth.uid() or public.is_super_admin())
with check (company_id = public.current_company_id() or user_id = auth.uid() or public.is_super_admin());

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
