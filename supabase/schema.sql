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

-- Enterprise extensions
alter table if exists users drop constraint if exists users_role_check;
alter table if exists users
  add constraint users_role_check
  check (role in ('owner', 'admin', 'member', 'super_admin'));

alter table if exists users add column if not exists mfa_enabled boolean not null default false;
alter table if exists companies add column if not exists is_banned boolean not null default false;
alter table if exists companies add column if not exists website text;
alter table if exists integrations add column if not exists token_expires_at timestamptz;
alter table if exists integrations add column if not exists metadata jsonb not null default '{}'::jsonb;
alter table if exists subscriptions add column if not exists trial_ends_at timestamptz;
alter table if exists subscriptions add column if not exists next_billing_at timestamptz;
alter table if exists subscriptions add column if not exists currency text not null default 'INR';
alter table if exists subscriptions add column if not exists amount_paid numeric(12,2) not null default 0;

create table if not exists ai_agents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  role_key text not null check (role_key in ('sales', 'support', 'hr', 'custom')),
  role_label text not null,
  display_name text not null,
  monthly_price numeric(12,2) not null default 2999,
  status text not null default 'online' check (status in ('online', 'offline', 'training', 'paused')),
  system_prompt text not null,
  behavior_rules jsonb not null default '{}'::jsonb,
  tone text not null default 'professional',
  is_active boolean not null default true,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists agent_channels (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  agent_id uuid not null references ai_agents(id) on delete cascade,
  platform text not null check (platform in ('whatsapp', 'instagram', 'facebook', 'webchat', 'telegram')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique(agent_id, platform)
);

create table if not exists agent_training_profiles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  agent_id uuid not null references ai_agents(id) on delete cascade unique,
  company_knowledge jsonb not null default '{}'::jsonb,
  faqs jsonb not null default '[]'::jsonb,
  uploaded_knowledge jsonb not null default '[]'::jsonb,
  instruction text,
  system_prompt text,
  behavior_rules jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists knowledge_assets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  agent_id uuid not null references ai_agents(id) on delete cascade,
  source_type text not null check (source_type in ('pdf', 'url', 'text')),
  source_ref text,
  title text,
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  subscription_id uuid references subscriptions(id) on delete set null,
  invoice_no text not null unique,
  amount numeric(12,2) not null,
  currency text not null default 'INR',
  status text not null default 'paid' check (status in ('paid', 'pending', 'failed')),
  pdf_url text,
  metadata jsonb not null default '{}'::jsonb,
  issued_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists generated_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  report_type text not null,
  format text not null check (format in ('pdf', 'csv', 'excel', 'gsheet')),
  payload jsonb not null default '{}'::jsonb,
  download_url text,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists team_members (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner', 'admin', 'member')),
  status text not null default 'invited' check (status in ('invited', 'active', 'revoked')),
  invited_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(company_id, email)
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  action text not null,
  resource text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists integration_webhooks (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
  platform text not null,
  verify_token text not null,
  signing_secret text,
  webhook_url text,
  created_at timestamptz not null default now()
);

create table if not exists support_tickets (
  id uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id) on delete set null,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  category text not null default 'general' check (category in ('general', 'billing', 'technical', 'onboarding', 'integration')),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table ai_agents enable row level security;
alter table agent_channels enable row level security;
alter table agent_training_profiles enable row level security;
alter table knowledge_assets enable row level security;
alter table invoices enable row level security;
alter table generated_reports enable row level security;
alter table team_members enable row level security;
alter table audit_logs enable row level security;
alter table integration_webhooks enable row level security;
alter table support_tickets enable row level security;

create policy if not exists "allow_all_ai_agents" on ai_agents for all using (true) with check (true);
create policy if not exists "allow_all_agent_channels" on agent_channels for all using (true) with check (true);
create policy if not exists "allow_all_agent_training_profiles" on agent_training_profiles for all using (true) with check (true);
create policy if not exists "allow_all_knowledge_assets" on knowledge_assets for all using (true) with check (true);
create policy if not exists "allow_all_invoices" on invoices for all using (true) with check (true);
create policy if not exists "allow_all_generated_reports" on generated_reports for all using (true) with check (true);
create policy if not exists "allow_all_team_members" on team_members for all using (true) with check (true);
create policy if not exists "allow_all_audit_logs" on audit_logs for all using (true) with check (true);
create policy if not exists "allow_all_integration_webhooks" on integration_webhooks for all using (true) with check (true);
create policy if not exists "allow_all_support_tickets" on support_tickets for all using (true) with check (true);

-- AI router production tables
create table if not exists ai_model_preferences (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade unique,
  mode text not null default 'speed_optimized' check (mode in ('cost_optimized', 'speed_optimized', 'accuracy_optimized')),
  primary_provider text not null default 'openai' check (primary_provider in ('openai', 'gemini', 'groq', 'anthropic')),
  backup_provider text not null default 'anthropic' check (backup_provider in ('openai', 'gemini', 'groq', 'anthropic')),
  free_provider text not null default 'groq' check (free_provider in ('openai', 'gemini', 'groq', 'anthropic')),
  updated_by uuid references users(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id) on delete cascade,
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

create index if not exists idx_ai_model_preferences_company_id on ai_model_preferences(company_id);
create index if not exists idx_ai_usage_logs_company_created on ai_usage_logs(company_id, created_at desc);

alter table ai_model_preferences enable row level security;
alter table ai_usage_logs enable row level security;

create policy if not exists "allow_all_ai_model_preferences" on ai_model_preferences for all using (true) with check (true);
create policy if not exists "allow_all_ai_usage_logs" on ai_usage_logs for all using (true) with check (true);

create table if not exists blog_posts (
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

create index if not exists idx_blog_posts_cluster on blog_posts(cluster_group);
create index if not exists idx_blog_posts_publish_status on blog_posts(publish_status);
create index if not exists idx_blog_posts_seo_score on blog_posts(seo_score desc);
create index if not exists idx_blog_posts_keyword on blog_posts(primary_keyword);

alter table blog_posts enable row level security;
create policy if not exists "allow_all_blog_posts" on blog_posts for all using (true) with check (true);
