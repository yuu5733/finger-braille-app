create table public.practice_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null,
  score integer not null check (score >= 0),
  duration_sec integer not null check (duration_sec >= 0),
  created_at timestamptz not null default now()
);

create index practice_logs_user_id_created_at_idx
  on public.practice_logs (user_id, created_at desc);

alter table public.practice_logs enable row level security;

create policy "Users can view own practice logs"
  on public.practice_logs
  for select
  using (auth.uid() = user_id);

create policy "Users can insert own practice logs"
  on public.practice_logs
  for insert
  with check (auth.uid() = user_id);
