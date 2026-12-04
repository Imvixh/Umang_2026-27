-- Umang 2026-27 — migration 00006: all-match duplicate rule (2026-12-05)
-- Organiser's rule: a duplicate in the SAME game is counted only when the
-- FULL data matches (name + email + phone + registration number + roll
-- number). The old unique (college_id, registration_number) on students
-- would block a partial match from ever becoming its own record, so it is
-- dropped here. Same-game protection now lives in:
--   (a) the /api/register all-match pre-check, and
--   (b) unique (student_id, game_id) on registrations (unchanged).
-- Run in Supabase Dashboard > SQL Editor. Safe to run once.

alter table public.students
  drop constraint if exists students_college_id_registration_number_key;
