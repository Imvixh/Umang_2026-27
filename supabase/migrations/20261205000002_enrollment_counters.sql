-- ============================================================================
-- Umang 2026-27 — Migration 2: Enrollment ID number counters
-- Prepared: 2026-12-05 (real build, Phase 1)
-- RUN THIS in the Supabase SQL editor (after 20261204000001_umang_schema.sql).
--
-- WHY: Enrollment IDs are CODE + '-' + unique number (BUX-10001, BKT-10002…).
-- This table hands out the next number per college atomically, so two
-- students registering at the same moment can never get the same number.
-- The TEAM counter issues the number inside team Registration IDs
-- (UMANG27-TEAM-10001…). Numbers start at 10001.
-- The app also has a random-suffix fallback, so registration keeps working
-- even before this migration is run — but run it for clean serial IDs.
-- ============================================================================

create table if not exists public.enrollment_counters (
  code     text primary key,          -- BUX / BKT / KMR / SSR / CHN / TEAM
  next_val integer not null default 10001
);

insert into public.enrollment_counters (code, next_val) values
  ('BUX', 10001),
  ('BKT', 10001),
  ('KMR', 10001),
  ('SSR', 10001),
  ('CHN', 10001),
  ('TEAM', 10001)
on conflict (code) do nothing;

alter table public.enrollment_counters enable row level security;
-- No public policies: only the server (secret key) touches this table.

create or replace function public.next_enrollment_number(p_code text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v integer;
begin
  insert into public.enrollment_counters (code, next_val)
  values (p_code, 10001)
  on conflict (code) do nothing;

  update public.enrollment_counters
     set next_val = next_val + 1
   where code = p_code
  returning next_val - 1 into v;

  return v;
end;
$$;
