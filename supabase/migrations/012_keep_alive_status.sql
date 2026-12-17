-- ============================================================
-- Migration 012: record the daily keep-alive ping
-- ============================================================
-- Supabase pauses a free project after about a week without activity. A
-- Vercel cron calls /api/keep-alive once a day; this table records when it
-- last got through, so the dashboard can warn when the pings stop (the old
-- GitHub Actions ping was switched off by GitHub and nobody noticed).
--
-- One row. tracking_since starts the clock when this migration runs, so a
-- cron that never manages a single ping still raises the warning.
--
-- Run this whenever: until it has run, the route only reads, and the
-- dashboard says tracking hasn't started.

create table if not exists public.keep_alive (
  id             smallint primary key default 1 check (id = 1),
  last_ping_at   timestamptz,
  tracking_since timestamptz not null default now()
);

insert into public.keep_alive (id) values (1) on conflict (id) do nothing;

alter table public.keep_alive enable row level security;

-- Single-operator business: every authenticated user is the owner (see 007).
-- Read-only on purpose: the ping is written by the server with the service
-- role, which bypasses RLS, so nothing in the browser can fake one.
drop policy if exists "Owner reads the keep-alive status" on public.keep_alive;
create policy "Owner reads the keep-alive status"
  on public.keep_alive
  for select
  to authenticated
  using (true);
