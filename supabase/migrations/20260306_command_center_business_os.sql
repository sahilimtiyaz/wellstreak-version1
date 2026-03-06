begin;

create table if not exists public.command_center_reports (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  report_date date not null default current_date,
  report_text text not null,
  executive_summary jsonb not null default '{}'::jsonb,
  report_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, report_date)
);

create table if not exists public.lead_intelligence (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  contact_id uuid references public.crm_contacts(id) on delete set null,
  conversation_id uuid references public.inbox_conversations(id) on delete set null,
  channel text not null check (channel in ('whatsapp', 'instagram', 'facebook', 'telegram', 'webchat')),
  intent_score integer not null default 0 check (intent_score >= 0 and intent_score <= 100),
  signals text[] not null default '{}',
  recommended_action text,
  status text not null default 'open' check (status in ('open', 'actioned', 'won', 'lost')),
  detected_on date not null default current_date,
  detected_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.employee_performance_reviews (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  ai_agent_id uuid references public.ai_agents(id) on delete set null,
  review_date date not null default current_date,
  conversations_handled integer not null default 0,
  lead_signals_detected integer not null default 0,
  resolution_rate numeric(5,2) not null default 0,
  customer_satisfaction numeric(5,2) not null default 0,
  escalations integer not null default 0,
  response_time_ms integer not null default 0,
  performance_score numeric(5,2) not null default 0,
  strength text,
  weakness text,
  suggestion text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, ai_agent_id, review_date)
);

create table if not exists public.automation_recommendations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  source text not null default 'command_center',
  title text not null,
  description text not null,
  trigger_config jsonb not null default '{}'::jsonb,
  action_config jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'applied', 'ignored')),
  applied_flow_id uuid references public.automation_flows(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  applied_at timestamptz,
  applied_by uuid references public.users(id) on delete set null
);

create table if not exists public.business_insights (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  insight_type text not null check (insight_type in ('trend', 'risk', 'opportunity', 'recommendation')),
  title text not null,
  body text not null,
  signal_strength numeric(5,2) not null default 0,
  insight_date date not null default current_date,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (company_id, insight_type, title, insight_date)
);

create index if not exists idx_command_center_reports_company_date on public.command_center_reports(company_id, report_date desc);
create index if not exists idx_lead_intelligence_company_score on public.lead_intelligence(company_id, detected_on desc, intent_score desc);
create index if not exists idx_lead_intelligence_company_status on public.lead_intelligence(company_id, status);
create index if not exists idx_employee_reviews_company_date on public.employee_performance_reviews(company_id, review_date desc);
create index if not exists idx_automation_recommendations_company_status on public.automation_recommendations(company_id, status, created_at desc);
create index if not exists idx_business_insights_company_date on public.business_insights(company_id, insight_date desc, signal_strength desc);

alter table public.command_center_reports enable row level security;
alter table public.lead_intelligence enable row level security;
alter table public.employee_performance_reviews enable row level security;
alter table public.automation_recommendations enable row level security;
alter table public.business_insights enable row level security;

drop policy if exists "tenant_command_center_reports" on public.command_center_reports;
drop policy if exists "tenant_lead_intelligence" on public.lead_intelligence;
drop policy if exists "tenant_employee_performance_reviews" on public.employee_performance_reviews;
drop policy if exists "tenant_automation_recommendations" on public.automation_recommendations;
drop policy if exists "tenant_business_insights" on public.business_insights;

create policy "tenant_command_center_reports"
on public.command_center_reports
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_lead_intelligence"
on public.lead_intelligence
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_employee_performance_reviews"
on public.employee_performance_reviews
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_automation_recommendations"
on public.automation_recommendations
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_business_insights"
on public.business_insights
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

grant all privileges on public.command_center_reports, public.lead_intelligence, public.employee_performance_reviews,
  public.automation_recommendations, public.business_insights
to anon, authenticated, service_role;

commit;
