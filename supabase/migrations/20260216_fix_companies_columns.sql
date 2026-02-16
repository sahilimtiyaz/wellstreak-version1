-- WellStreak companies schema compatibility migration
-- Run in Supabase SQL Editor once.

create extension if not exists "pgcrypto";

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  company_name text,
  industry text,
  size text,
  country text,
  subscription_plan text,
  trial_ends_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.companies add column if not exists company_name text;
alter table public.companies add column if not exists industry text;
alter table public.companies add column if not exists size text;
alter table public.companies add column if not exists country text;
alter table public.companies add column if not exists subscription_plan text;
alter table public.companies add column if not exists trial_ends_at timestamptz;
alter table public.companies add column if not exists created_at timestamptz not null default now();

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'companies' and column_name = 'name'
  ) then
    execute 'update public.companies set company_name = coalesce(company_name, name)';
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'companies' and column_name = 'plan_type'
  ) then
    execute 'update public.companies set subscription_plan = coalesce(subscription_plan, plan_type)';
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'companies' and column_name = 'plan'
  ) then
    execute 'update public.companies set subscription_plan = coalesce(subscription_plan, plan)';
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'companies' and column_name = 'trial_end_at'
  ) then
    execute 'update public.companies set trial_ends_at = coalesce(trial_ends_at, trial_end_at)';
  end if;

  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public' and table_name = 'companies' and column_name = 'trial_end'
  ) then
    execute 'update public.companies set trial_ends_at = coalesce(trial_ends_at, trial_end)';
  end if;
end $$;

update public.companies
set
  company_name = coalesce(company_name, 'Workspace'),
  industry = coalesce(industry, 'Unknown'),
  size = coalesce(size, '1-10'),
  country = coalesce(country, 'IN'),
  subscription_plan = coalesce(subscription_plan, 'single_monthly');

alter table public.companies alter column company_name set not null;
alter table public.companies alter column industry set not null;
alter table public.companies alter column size set not null;
alter table public.companies alter column country set not null;
alter table public.companies alter column subscription_plan set not null;

