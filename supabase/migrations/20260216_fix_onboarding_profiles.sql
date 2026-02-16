-- WellStreak onboarding_profiles schema compatibility migration
-- Run in Supabase SQL Editor once.

create extension if not exists "pgcrypto";

create table if not exists public.onboarding_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  company_id uuid references public.companies(id) on delete cascade,
  goals text[] not null default '{}',
  referral_source text,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.onboarding_profiles add column if not exists id uuid default gen_random_uuid();
alter table public.onboarding_profiles add column if not exists user_id uuid references public.users(id) on delete cascade;
alter table public.onboarding_profiles add column if not exists company_id uuid references public.companies(id) on delete cascade;
alter table public.onboarding_profiles add column if not exists goals text[] default '{}';
alter table public.onboarding_profiles add column if not exists referral_source text;
alter table public.onboarding_profiles add column if not exists completed_at timestamptz;
alter table public.onboarding_profiles add column if not exists created_at timestamptz default now();

update public.onboarding_profiles
set
  goals = coalesce(goals, '{}'),
  created_at = coalesce(created_at, now());

alter table public.onboarding_profiles alter column goals set default '{}';
alter table public.onboarding_profiles alter column created_at set default now();

alter table public.onboarding_profiles enable row level security;
create policy if not exists "allow_all_onboarding_profiles" on public.onboarding_profiles for all using (true) with check (true);
