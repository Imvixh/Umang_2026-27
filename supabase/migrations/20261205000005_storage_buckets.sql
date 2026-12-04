-- ============================================================================
-- Umang 2026-27 — Migration 5: storage buckets
-- Prepared: 2026-12-05 (fix for registration error "Bucket not found")
-- RUN THIS in the Supabase SQL editor.
--
-- WHY: registration uploads the passport photo / ID card / slip to storage
-- buckets. The tables existed (migration 1) but the buckets were only ever
-- a dashboard step, and in this project they are missing — so the upload
-- failed with "Bucket not found" and registration could not complete.
-- This creates the three buckets with the exact names the code uses.
-- All PRIVATE (public = false). Safe to re-run: existing buckets are kept.
-- ============================================================================

insert into storage.buckets (id, name, public)
values
  ('umang-photos', 'umang-photos', false),
  ('umang-documents', 'umang-documents', false),
  ('umang-verification', 'umang-verification', false)
on conflict (id) do nothing;
