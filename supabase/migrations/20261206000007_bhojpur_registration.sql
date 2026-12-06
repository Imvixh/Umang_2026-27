-- ============================================================================
-- Umang 2026-27 — Migration 7: GEC Bhojpur registration OPEN
-- Prepared: 2026-12-06 — the user reversed his earlier host-only decision
-- ("it's my mistake") — Bhojpur students now register through the portal
-- for ALL games, like the other five colleges. Bhojpur stays the host.
--
-- WHAT THE APP ACTUALLY NEEDS FROM THE DATABASE:
--  1. public.colleges row for Bhojpur (id 1) — ALREADY EXISTS: it was
--     inserted by migration 20261204000001 (role 'host'). The insert below
--     is a no-op safety net only.
--  2. An enrollment_counters row for the new prefix 'BHP' — NOT strictly
--     required: public.next_enrollment_number() (migration 00002) inserts
--     a missing counter row itself (starting at 10001) the first time a
--     code is used, so the first Bhojpur student automatically gets
--     BHP-10001. The insert below just pre-creates it cleanly.
--
-- Both statements are idempotent — safe to run once in the SQL Editor,
-- and safe to skip entirely.
-- ============================================================================

insert into public.colleges (id, name, short_name, role) values
  (1, 'Government Engineering College, Bhojpur', 'Bhojpur', 'host')
on conflict (id) do nothing;

insert into public.enrollment_counters (code, next_val) values
  ('BHP', 10001)
on conflict (code) do nothing;
