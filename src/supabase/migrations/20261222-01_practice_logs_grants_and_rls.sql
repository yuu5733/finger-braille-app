grant usage on schema public to authenticated;
grant select, insert on table public.practice_logs to authenticated;

alter table public.practice_logs enable row level security;

drop policy if exists "Users can view own practice logs" on public.practice_logs;
create policy "Users can view own practice logs"
  on public.practice_logs
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own practice logs" on public.practice_logs;
create policy "Users can insert own practice logs"
  on public.practice_logs
  for insert
  to authenticated
  with check (auth.uid() = user_id);
