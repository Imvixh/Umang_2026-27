-- ============================================================================
-- Umang 2026-27 — Migration 3: Culture & Arts event name on teams
-- Prepared: 2026-12-05 (real build, Phase 1)
-- RUN THIS in the Supabase SQL editor (after 20261204000001_umang_schema.sql).
--
-- WHY: The Culture & Arts form has a mandatory "Select Event" dropdown
-- (Singing, Dumb Charades, Debate, …). The act is stored as a team row;
-- this column keeps the chosen event with the act. The app works without
-- it (it folds the event into the team name as a fallback), but this is
-- the clean home for it.
-- ============================================================================

alter table public.teams
  add column if not exists event_name text;
