-- WellStreak-io core schema
-- Run in Supabase SQL editor.

create extension if not exists "pgcrypto";

create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  industry text not null,
  size text not null,
  country text not null,
  subscription_plan text not null,
  trial_ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key,
  email text not null unique,
  full_name text not null,
  company_id uuid references companies(id) on delete set null,
  role text not null check (role in ('owner', 'admin', 'member')),
  referral_code text unique,
  created_at timestamptz not null default now()
);

create table if not exists onboarding_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  goals text[] not null default '{}',
  referral_source text,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists employees (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  role text not null check (role in ('sales', 'support', 'hr')),
  tone text not null default 'professional',
  is_active boolean not null default true,
  allowed_actions text[] not null default '{}',
  escalation_rules text[] not null default '{}',
  platform_behavior_rules text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists employee_training (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references employees(id) on delete cascade,
  knowledge_type text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists integrations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  platform text not null check (platform in ('webchat', 'whatsapp', 'instagram', 'facebook', 'telegram')),
  access_token text,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  unique(company_id, platform)
);

create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  employee_id uuid references employees(id) on delete set null,
  platform text not null,
  customer_identifier text not null,
  message text not null,
  sender text not null check (sender in ('user', 'ai')),
  created_at timestamptz not null default now()
);

create table if not exists subscriptions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  plan_type text not null,
  status text not null default 'trial',
  razorpay_order_id text,
  razorpay_payment_id text,
  started_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_user_id uuid not null references users(id) on delete cascade,
  referred_company_id uuid references companies(id) on delete set null,
  commission_percent numeric not null default 10,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

alter table companies enable row level security;
alter table users enable row level security;
alter table employees enable row level security;
alter table employee_training enable row level security;
alter table integrations enable row level security;
alter table conversations enable row level security;
alter table subscriptions enable row level security;
alter table referrals enable row level security;
alter table onboarding_profiles enable row level security;

-- Baseline policies (replace with auth.uid() + claims-based policies for production).
create policy if not exists "allow_all_companies" on companies for all using (true) with check (true);
create policy if not exists "allow_all_users" on users for all using (true) with check (true);
create policy if not exists "allow_all_employees" on employees for all using (true) with check (true);
create policy if not exists "allow_all_employee_training" on employee_training for all using (true) with check (true);
create policy if not exists "allow_all_integrations" on integrations for all using (true) with check (true);
create policy if not exists "allow_all_conversations" on conversations for all using (true) with check (true);
create policy if not exists "allow_all_subscriptions" on subscriptions for all using (true) with check (true);
create policy if not exists "allow_all_referrals" on referrals for all using (true) with check (true);
create policy if not exists "allow_all_onboarding_profiles" on onboarding_profiles for all using (true) with check (true);
