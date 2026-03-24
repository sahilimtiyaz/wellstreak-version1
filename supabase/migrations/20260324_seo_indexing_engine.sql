create table if not exists public.index_tracking (
  id uuid primary key default gen_random_uuid(),
  url text not null unique,
  status text not null default 'pending' check (status in ('pending', 'indexed', 'not_indexed')),
  submitted_at timestamptz,
  last_checked timestamptz,
  last_indexed_at timestamptz,
  next_retry_at timestamptz,
  retry_count integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_index_tracking_status on public.index_tracking(status, next_retry_at);
create index if not exists idx_index_tracking_submitted on public.index_tracking(submitted_at desc);

create table if not exists public.index_queue (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  action text not null default 'url_updated',
  reason text,
  status text not null default 'queued' check (status in ('queued', 'processing', 'done', 'failed')),
  attempts integer not null default 0,
  available_at timestamptz not null default now(),
  processed_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_index_queue_status on public.index_queue(status, available_at);
create index if not exists idx_index_queue_url on public.index_queue(url, status, created_at desc);
