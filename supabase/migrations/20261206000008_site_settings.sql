-- ============================================================================
-- Umang 2026-27 — Migration 8: site settings (registration open/close switch)
-- Prepared: 2026-12-06
-- RUN THIS in the Supabase SQL editor (after the earlier migrations).
--
-- WHY: the admin dashboard gets a Registration Open / Close toggle. The
-- state lives in this one-row-per-key table so the admin panel, the public
-- status endpoint and the registration API all read the same value.
-- Default: registration_open = 'true' (portal open, exactly as today).
-- Access: the app only talks to the database through the secret key
-- (service_role); migration 4's default privileges already grant
-- service_role access to new tables, and the explicit grant below keeps
-- this table covered even if defaults were changed.
-- ============================================================================

create table if not exists public.site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (key, value)
values ('registration_open', 'true')
on conflict (key) do nothing;

grant select, insert, update, delete on public.site_settings to service_role;
