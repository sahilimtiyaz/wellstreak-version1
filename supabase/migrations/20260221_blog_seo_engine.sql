-- Well Streak AI blog SEO engine schema
-- Safe to run multiple times

begin;

create table if not exists public.blog_posts (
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

create index if not exists idx_blog_posts_cluster on public.blog_posts(cluster_group);
create index if not exists idx_blog_posts_publish_status on public.blog_posts(publish_status);
create index if not exists idx_blog_posts_seo_score on public.blog_posts(seo_score desc);
create index if not exists idx_blog_posts_keyword on public.blog_posts(primary_keyword);

alter table public.blog_posts enable row level security;

drop policy if exists "allow_all_blog_posts" on public.blog_posts;
create policy "allow_all_blog_posts" on public.blog_posts for all using (true) with check (true);

grant all privileges on public.blog_posts to anon, authenticated, service_role;

commit;

