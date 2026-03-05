begin;

alter table if exists public.meta_integrations
  add column if not exists phone_number_id text;

alter table if exists public.meta_integrations
  add column if not exists phone_number_display text;

alter table if exists public.meta_integrations
  add column if not exists phone_verified_name text;

alter table if exists public.meta_integrations
  add column if not exists refresh_token text;

alter table if exists public.meta_integrations
  add column if not exists status text not null default 'pending'
  check (status in ('pending', 'connected', 'active', 'error'));

alter table if exists public.meta_integrations
  add column if not exists last_message_received_at timestamptz;

create index if not exists idx_meta_integrations_phone_number on public.meta_integrations(phone_number_id);
create index if not exists idx_meta_integrations_status on public.meta_integrations(status);

create table if not exists public.meta_webhook_events (
  event_id text primary key,
  processed_at timestamptz not null default now()
);

alter table public.meta_webhook_events enable row level security;

drop policy if exists "allow_service_role_meta_webhook_events" on public.meta_webhook_events;
create policy "allow_service_role_meta_webhook_events"
on public.meta_webhook_events
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

grant all privileges on public.meta_webhook_events to service_role;

commit;
