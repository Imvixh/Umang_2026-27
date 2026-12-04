-- ============================================================================
-- Umang 2026-27 — Supabase schema, DRAFT (NOT run, NOT pushed)
-- Prepared: 2026-12-04 (Fri) — Day 1 foundation, per Architecture Plan
--   ~/workspace/your_files/umang-2026-27-architecture-plan/
--   (13-page PDF, 2026-12-01)
-- Review before running in Supabase SQL editor. Run ONLY when Vishal says so.
--
-- DECISIONS BAKED IN (from Vishal, supersede the plan where noted):
--  * Team games = CAPTAIN registers the whole team (2026-12-01 decision,
--    railway-ticket style, "Add Member" per player). ONE Registration ID
--    per team, sent to the captain's email. This SUPERSEDES plan p.6,
--    which had individual registration + team-name field.
--  * Individual games = single-person form, one Enrollment ID per student.
--  * Enrollment ID format UMANG27-XXXXXX (plan p.7; exact format still to
--    confirm — see PENDING below).
--  * Verification desk: search by name OR Enrollment/Registration ID ->
--    system-generated Umang ID card (from submitted details + passport
--    photo) + webcam LIVE photo -> one-page PDF -> print -> mark verified.
--    Uploaded college ID card is NEVER printed (plan pp.9-10).
--  * College = fixed dropdown of the 6 colleges only, never free text.
--  * One student, one identity: college + registration number identifies
--    the person; same student in several games = one student row, one
--    Enrollment ID, one row per game in registrations.
--
-- PENDING INPUTS (do NOT block running this schema — games/coordinators
-- are data, loaded later; see plan p.14):
--  * Member limits for Athletics, Chess, Table Tennis, Culture & Arts
--    (Cricket 14, Kabaddi 9, Volleyball 8, Badminton 3, Carrom 3 are SET)
--  * Rule book per game, date/time schedule per game
--  * Coordinator name + contact per game, faculty per game
--  * Principal name, real GEC Bhojpur campus/ground photos
--  * Previous intra-college tournament info
--  * Enrollment ID exact format confirmation
--  * Who holds the admin login(s); domain/link for go-live
-- ============================================================================

-- --- Colleges: fixed list of 6 (host + 5 visiting) -------------------------
create table if not exists public.colleges (
  id          smallint primary key,
  name        text not null unique,          -- e.g. 'GEC Bhojpur'
  short_name  text not null unique,          -- e.g. 'Bhojpur' (dropdown label)
  role        text not null default 'visiting', -- 'host' for Bhojpur
  created_at  timestamptz not null default now()
);

insert into public.colleges (id, name, short_name, role) values
  (1, 'Government Engineering College, Bhojpur', 'Bhojpur', 'host'),
  (2, 'Government Engineering College, Buxar', 'Buxar', 'visiting'),
  (3, 'Bakhtiyarpur College of Engineering', 'Bakhtiyarpur', 'visiting'),
  (4, 'Government Engineering College, Kaimur', 'Kaimur', 'visiting'),
  (5, 'Shershah Engineering College, Sasaram', 'Sasaram', 'visiting'),
  (6, 'Nalanda College of Engineering, Chandi', 'Chandi', 'visiting')
on conflict (id) do nothing;

-- --- Games: content is data — add a row per game when the final list lands -
create table if not exists public.games (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,      -- e.g. 'cricket' -> /games/cricket
  name            text not null,             -- e.g. 'Cricket'
  category        text not null check (category in ('team', 'individual')),
  member_limit    smallint,                  -- team games only; set by organisers
  description     text,
  rule_book_text  text,
  rule_book_url   text,                      -- PDF in Storage
  ground_photo_url text,
  venue           text,
  scheduled_at    timestamptz,               -- date/time when received
  coordinator_name text,
  coordinator_phone text,
  coordinator_email text,
  is_proposed     boolean not null default true, -- false once final list confirms it
  created_at      timestamptz not null default now()
);

-- 9 games (list confirmed 2026-12-05). member_limit = players the captain
-- can ADD, per college per game (captain not counted). Limits set by Vishal
-- on 2026-12-05 for 5 games; Athletics/Chess/Table Tennis/Culture & Arts
-- limits not yet decided — NULL until he confirms.
insert into public.games (slug, name, category, member_limit) values
  ('cricket', 'Cricket', 'team', 14),
  ('kabaddi', 'Kabaddi', 'team', 9),
  ('badminton', 'Badminton', 'team', 3),
  ('volleyball', 'Volleyball', 'team', 8),
  ('athletics', 'Athletics', 'individual', null),
  ('carrom', 'Carrom', 'team', 3),
  ('chess', 'Chess', 'individual', null),
  ('table-tennis', 'Table Tennis', 'individual', null),
  ('culture-arts', 'Culture & Arts', 'individual', null)
on conflict (slug) do nothing;

-- --- Students: one row per person, one Enrollment ID ------------------------
create table if not exists public.students (
  id                  uuid primary key default gen_random_uuid(),
  enrollment_id       text not null unique,  -- UMANG27-XXXXXX, generated by app
  full_name           text not null,
  college_id          smallint not null references public.colleges(id),
  roll_number         text not null,
  registration_number text not null,
  email               text not null,
  mobile              text not null check (mobile ~ '^[6-9][0-9]{9}$'),
  passport_photo_path text not null,         -- Storage path; goes on Umang ID card
  id_card_path        text not null,         -- supporting doc only, NEVER printed
  slip_path           text not null,         -- supporting doc only
  created_at          timestamptz not null default now(),
  unique (college_id, registration_number)   -- duplicate-person protection
);
create index if not exists students_name_idx on public.students (full_name);

-- --- Teams: captain registers the whole team; ONE Registration ID per team --
create table if not exists public.teams (
  id              uuid primary key default gen_random_uuid(),
  registration_id text not null unique,      -- e.g. UMANG27-TEAM-XXXXXX; to captain's email
  game_id         uuid not null references public.games(id),
  team_name       text not null,
  captain_id      uuid not null references public.students(id),
  created_at      timestamptz not null default now()
);

-- --- Team members: one row per player, with full details + photo each ------
-- (member is a student row; a student may play in several games/teams)
create table if not exists public.team_members (
  team_id    uuid not null references public.teams(id) on delete cascade,
  student_id uuid not null references public.students(id),
  added_at   timestamptz not null default now(),
  primary key (team_id, student_id)
);

-- --- Registrations: one row per student per game (the game-wise lists) -----
create table if not exists public.registrations (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.students(id),
  game_id     uuid not null references public.games(id),
  team_id     uuid references public.teams(id) on delete set null, -- null = individual
  created_at  timestamptz not null default now(),
  unique (student_id, game_id)               -- same game twice = blocked
);
create index if not exists registrations_game_idx on public.registrations (game_id);
create index if not exists registrations_college_idx
  on public.registrations (student_id);

-- --- Verification: match-day desk, once per person --------------------------
create table if not exists public.verifications (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null unique references public.students(id),
  live_photo_path text,                       -- webcam capture at the desk
  verification_pdf_path text,                 -- one-page ID card + live photo PDF
  verified_at     timestamptz,
  verified_by     text,                       -- admin identity
  status          text not null default 'pending'
                  check (status in ('pending', 'verified'))
);

-- --- Row Level Security: on by default; admin-only policies to be added ----
-- TODO (Day 2, with Supabase Auth admin login): add policies so ONLY the
-- admin role can SELECT/INSERT/UPDATE these tables; public registration
-- writes go through server-side code with the service key, never anon.
alter table public.colleges      enable row level security;
alter table public.games         enable row level security;
alter table public.students      enable row level security;
alter table public.teams         enable row level security;
alter table public.team_members  enable row level security;
alter table public.registrations enable row level security;
alter table public.verifications enable row level security;

-- --- Storage buckets (create in Supabase Dashboard > Storage, or via API) ---
-- umang-photos  (passport photos — shown on ID card)
-- umang-documents (college ID card + registration slip — admin check only)
-- umang-verification (live photos + verification PDFs)
-- All buckets PRIVATE. No public URLs for documents.
