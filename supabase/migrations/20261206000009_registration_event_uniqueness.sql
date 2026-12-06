-- ============================================================================
-- Umang 2026-27 — Migration 9: per-event duplicate rule for event games
-- Prepared: 2026-12-06 (user's decision: multi-event participation allowed)
--
-- WHY: The organiser's rule is that a student MAY take part in several
-- events — including several events of the SAME event game (Athletics /
-- Culture & Arts), e.g. Sprint 100 m AND Long Jump — but may register
-- only ONCE in the same event. The old unique (student_id, game_id) on
-- registrations made a second event entry in the same game impossible at
-- the database level, even though the app now allows it.
--
-- This migration:
--   (a) adds registrations.event_name — the chosen event, copied from
--       the team row the registration belongs to (NULL for other games),
--   (b) backfills it for existing Athletics / Culture & Arts rows,
--   (c) replaces unique (student_id, game_id) with a unique index on
--       (student_id, game_id, coalesce(event_name, '')) — non-event
--       games keep exactly one row per student per game; event games
--       keep exactly one row per student per game per event.
--
-- RUN THIS in the Supabase SQL editor (after the earlier migrations).
-- Safe to run once.
-- ============================================================================

alter table public.registrations
  add column if not exists event_name text;

update public.registrations r
set event_name = t.event_name
from public.teams t
where r.team_id = t.id
  and r.event_name is null
  and t.event_name is not null;

alter table public.registrations
  drop constraint if exists registrations_student_id_game_id_key;

create unique index if not exists registrations_student_game_event_key
  on public.registrations (student_id, game_id, coalesce(event_name, ''));
