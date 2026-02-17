-- WellStreak enterprise platform upgrade
-- Adds advanced AI agent modules, reporting, admin ops, and stricter tenancy policies.

begin;

create extension if not exists "pgcrypto";

-- Expand role support for admin panel.
do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conname = 'users_role_check'
      and conrelid = 'public.users'::regclass
  ) then
    alter table public.users drop constraint users_role_check;
  end if;
exception
  when undefined_table then null;
end $$;

alter table if exists public.users
  add constraint users_role_check
  check (role in ('owner', 'admin', 'member', 'super_admin'));

alter table if exists public.users add column if not exists mfa_enabled boolean not null default false;

alter table if exists public.companies add column if not exists is_banned boolean not null default false;
alter table if exists public.companies add column if not exists website text;

alter table if exists public.subscriptions add column if not exists trial_ends_at timestamptz;
alter table if exists public.subscriptions add column if not exists next_billing_at timestamptz;
alter table if exists public.subscriptions add column if not exists currency text not null default 'INR';
alter table if exists public.subscriptions add column if not exists amount_paid numeric(12,2) not null default 0;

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
create index if not exists idx_ai_agents_status on public.ai_agents(company_id, status, is_active);
create index if not exists idx_agent_channels_company_platform on public.agent_channels(company_id, platform, is_active);
create index if not exists idx_agent_training_profiles_company on public.agent_training_profiles(company_id);
create index if not exists idx_knowledge_assets_agent on public.knowledge_assets(agent_id, created_at desc);
create index if not exists idx_invoices_company_created on public.invoices(company_id, created_at desc);
create index if not exists idx_generated_reports_company on public.generated_reports(company_id, created_at desc);
create index if not exists idx_team_members_company on public.team_members(company_id, status);
create index if not exists idx_audit_logs_company on public.audit_logs(company_id, created_at desc);
create index if not exists idx_integration_webhooks_company on public.integration_webhooks(company_id, platform);
create index if not exists idx_support_tickets_company on public.support_tickets(company_id, created_at desc);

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
for select
using (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_integration_webhooks"
on public.integration_webhooks
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_support_tickets"
on public.support_tickets
for all
using (company_id = public.current_company_id() or company_id is null or public.is_super_admin())
with check (company_id = public.current_company_id() or company_id is null or public.is_super_admin());

grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

commit;
