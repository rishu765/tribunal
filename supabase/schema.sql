create table if not exists public.tribunal_runs (
  id uuid primary key,
  status text not null check (status in ('queued', 'advocates', 'judges', 'succeeded', 'failed')),
  record jsonb not null
);

alter table public.tribunal_runs enable row level security;
revoke all on public.tribunal_runs from anon, authenticated;
grant select, insert, update on public.tribunal_runs to service_role;
