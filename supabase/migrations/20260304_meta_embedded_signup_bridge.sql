begin;

create table if not exists public.meta_integrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  business_id text not null,
  waba_id text,
  facebook_page_id text,
  instagram_business_id text,
  access_token text not null,
  token_expires_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, business_id)
);

create index if not exists idx_meta_integrations_user on public.meta_integrations(user_id);
create index if not exists idx_meta_integrations_waba on public.meta_integrations(waba_id);
create index if not exists idx_meta_integrations_facebook_page on public.meta_integrations(facebook_page_id);
create index if not exists idx_meta_integrations_instagram_business on public.meta_integrations(instagram_business_id);

alter table public.meta_integrations enable row level security;

drop policy if exists "tenant_meta_integrations" on public.meta_integrations;

create policy "tenant_meta_integrations"
on public.meta_integrations
for all
using (
  user_id = (select auth.uid())
  or exists (
    select 1
    from public.users u
    where u.id = meta_integrations.user_id
      and (u.company_id = public.current_company_id() or public.is_super_admin())
  )
)
with check (
  user_id = (select auth.uid())
  or exists (
    select 1
    from public.users u
    where u.id = meta_integrations.user_id
      and (u.company_id = public.current_company_id() or public.is_super_admin())
  )
);

grant all privileges on public.meta_integrations to anon, authenticated, service_role;

commit;

