begin;

create table if not exists public.channel_accounts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  platform text not null check (platform in ('whatsapp', 'instagram', 'facebook', 'telegram', 'webchat')),
  external_account_id text,
  account_name text,
  metadata jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.crm_contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text,
  phone text,
  email text,
  channel_origin text not null default 'webchat' check (channel_origin in ('whatsapp', 'instagram', 'facebook', 'telegram', 'webchat')),
  tags text[] not null default '{}',
  lead_score integer not null default 0 check (lead_score >= 0 and lead_score <= 100),
  purchase_intent text not null default 'unknown' check (purchase_intent in ('unknown', 'low', 'medium', 'high')),
  notes text,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inbox_conversations (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  contact_id uuid references public.crm_contacts(id) on delete set null,
  channel text not null check (channel in ('whatsapp', 'instagram', 'facebook', 'telegram', 'webchat')),
  channel_account_id uuid references public.channel_accounts(id) on delete set null,
  assigned_ai_employee uuid references public.ai_agents(id) on delete set null,
  status text not null default 'open' check (status in ('open', 'pending', 'resolved', 'closed')),
  ai_mode text not null default 'active' check (ai_mode in ('active', 'paused', 'human_takeover')),
  escalated_to_human boolean not null default false,
  unread_count integer not null default 0,
  last_message text,
  last_message_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inbox_messages (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  conversation_id uuid not null references public.inbox_conversations(id) on delete cascade,
  contact_id uuid references public.crm_contacts(id) on delete set null,
  channel text not null check (channel in ('whatsapp', 'instagram', 'facebook', 'telegram', 'webchat')),
  direction text not null check (direction in ('incoming', 'outgoing', 'system')),
  sender_type text not null check (sender_type in ('customer', 'ai', 'human', 'system')),
  sender_id uuid references public.users(id) on delete set null,
  content text,
  content_ciphertext text,
  message_external_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (content is not null or content_ciphertext is not null)
);

create table if not exists public.conversation_feedback (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  conversation_id uuid not null references public.inbox_conversations(id) on delete cascade,
  message_id uuid references public.inbox_messages(id) on delete set null,
  contact_id uuid references public.crm_contacts(id) on delete set null,
  rating smallint not null check (rating in (-1, 1)),
  feedback_text text,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.automation_flows (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name text not null,
  description text,
  trigger_type text not null default 'message_received',
  trigger_config jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_by uuid references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.automation_nodes (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  flow_id uuid not null references public.automation_flows(id) on delete cascade,
  node_key text not null,
  node_type text not null check (node_type in ('trigger', 'condition', 'action', 'delay', 'ai_decision')),
  label text not null,
  position_x integer not null default 0,
  position_y integer not null default 0,
  config jsonb not null default '{}'::jsonb,
  next_node_key text,
  created_at timestamptz not null default now(),
  unique (flow_id, node_key)
);

create table if not exists public.automation_executions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  flow_id uuid references public.automation_flows(id) on delete set null,
  conversation_id uuid references public.inbox_conversations(id) on delete set null,
  status text not null default 'queued' check (status in ('queued', 'running', 'completed', 'failed', 'skipped')),
  input_payload jsonb not null default '{}'::jsonb,
  result_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.employee_performance_metrics (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  ai_agent_id uuid references public.ai_agents(id) on delete set null,
  period_start date not null,
  period_end date not null,
  conversations_handled integer not null default 0,
  resolution_rate numeric(5,2) not null default 0,
  escalations integer not null default 0,
  satisfaction_score numeric(5,2) not null default 0,
  response_time_ms integer not null default 0,
  performance_score numeric(5,2) not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique(company_id, ai_agent_id, period_start, period_end)
);

create table if not exists public.ai_learning_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  ai_agent_id uuid references public.ai_agents(id) on delete set null,
  conversation_id uuid references public.inbox_conversations(id) on delete set null,
  event_type text not null,
  signal_strength numeric(5,2) not null default 0,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_improvement_suggestions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  ai_agent_id uuid references public.ai_agents(id) on delete set null,
  source_event_id uuid references public.ai_learning_events(id) on delete set null,
  title text not null,
  observation text not null,
  suggested_update text not null,
  status text not null default 'pending' check (status in ('pending', 'applied', 'ignored')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  applied_by uuid references public.users(id) on delete set null,
  applied_at timestamptz
);

create index if not exists idx_channel_accounts_company_platform on public.channel_accounts(company_id, platform, is_active);
create index if not exists idx_crm_contacts_company_last_seen on public.crm_contacts(company_id, last_seen desc);
create index if not exists idx_crm_contacts_company_score on public.crm_contacts(company_id, lead_score desc);
create index if not exists idx_inbox_conversations_company_updated on public.inbox_conversations(company_id, updated_at desc);
create index if not exists idx_inbox_conversations_contact on public.inbox_conversations(company_id, contact_id, channel);
create index if not exists idx_inbox_messages_conversation_created on public.inbox_messages(conversation_id, created_at asc);
create index if not exists idx_inbox_messages_company_created on public.inbox_messages(company_id, created_at desc);
create index if not exists idx_inbox_messages_external_id on public.inbox_messages(company_id, message_external_id);
create index if not exists idx_feedback_company_created on public.conversation_feedback(company_id, created_at desc);
create index if not exists idx_automation_flows_company on public.automation_flows(company_id, created_at desc);
create index if not exists idx_automation_nodes_flow on public.automation_nodes(flow_id, node_key);
create index if not exists idx_automation_exec_company on public.automation_executions(company_id, created_at desc);
create index if not exists idx_perf_metrics_company_agent on public.employee_performance_metrics(company_id, ai_agent_id, period_end desc);
create index if not exists idx_learning_events_company on public.ai_learning_events(company_id, created_at desc);
create index if not exists idx_suggestions_company_status on public.ai_improvement_suggestions(company_id, status, created_at desc);

alter table public.channel_accounts enable row level security;
alter table public.crm_contacts enable row level security;
alter table public.inbox_conversations enable row level security;
alter table public.inbox_messages enable row level security;
alter table public.conversation_feedback enable row level security;
alter table public.automation_flows enable row level security;
alter table public.automation_nodes enable row level security;
alter table public.automation_executions enable row level security;
alter table public.employee_performance_metrics enable row level security;
alter table public.ai_learning_events enable row level security;
alter table public.ai_improvement_suggestions enable row level security;

drop policy if exists "tenant_channel_accounts" on public.channel_accounts;
drop policy if exists "tenant_crm_contacts" on public.crm_contacts;
drop policy if exists "tenant_inbox_conversations" on public.inbox_conversations;
drop policy if exists "tenant_inbox_messages" on public.inbox_messages;
drop policy if exists "tenant_conversation_feedback" on public.conversation_feedback;
drop policy if exists "tenant_automation_flows" on public.automation_flows;
drop policy if exists "tenant_automation_nodes" on public.automation_nodes;
drop policy if exists "tenant_automation_executions" on public.automation_executions;
drop policy if exists "tenant_employee_performance_metrics" on public.employee_performance_metrics;
drop policy if exists "tenant_ai_learning_events" on public.ai_learning_events;
drop policy if exists "tenant_ai_improvement_suggestions" on public.ai_improvement_suggestions;

create policy "tenant_channel_accounts"
on public.channel_accounts
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_crm_contacts"
on public.crm_contacts
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_inbox_conversations"
on public.inbox_conversations
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_inbox_messages"
on public.inbox_messages
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_conversation_feedback"
on public.conversation_feedback
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_automation_flows"
on public.automation_flows
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_automation_nodes"
on public.automation_nodes
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_automation_executions"
on public.automation_executions
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_employee_performance_metrics"
on public.employee_performance_metrics
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_ai_learning_events"
on public.ai_learning_events
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

create policy "tenant_ai_improvement_suggestions"
on public.ai_improvement_suggestions
for all
using (company_id = public.current_company_id() or public.is_super_admin())
with check (company_id = public.current_company_id() or public.is_super_admin());

grant all privileges on public.channel_accounts, public.crm_contacts, public.inbox_conversations, public.inbox_messages,
  public.conversation_feedback, public.automation_flows, public.automation_nodes, public.automation_executions,
  public.employee_performance_metrics, public.ai_learning_events, public.ai_improvement_suggestions
to anon, authenticated, service_role;

commit;

