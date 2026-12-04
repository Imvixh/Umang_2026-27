-- ============================================================================
-- Umang 2026-27 — Migration 4: table privileges for the secret key
-- Prepared: 2026-12-05 (fix for dashboard error 42501)
-- RUN THIS in the Supabase SQL editor (after the earlier migrations).
--
-- WHY: the dashboard showed "42501 permission denied for table students".
-- The tables exist and the secret key is correct, but the tables were
-- created by SQL and never GRANTED any privilege to the service_role
-- (the role the secret key acts as). RLS is not the problem — the secret
-- key bypasses RLS; it simply had no table privileges at all.
-- The app touches the database ONLY through the secret key (registration
-- API + admin panel), so granting service_role is sufficient and the
-- tables stay closed to the public publishable key.
-- ============================================================================

grant usage on schema public to service_role;

grant select, insert, update, delete
  on all tables in schema public to service_role;

grant usage, select, update
  on all sequences in schema public to service_role;

grant execute on all functions in schema public to service_role;

-- Future tables/functions created in this project get the same access
-- automatically, so this does not break again.
alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select, update on sequences to service_role;
alter default privileges in schema public
  grant execute on functions to service_role;
