# Umang 2026-27

Inter-college fest registration site for GEC Bhojpur — Patna Division level,
14–16 December 2026. Design: Design 3 — Premium Dark (approved).
Real build: Next.js (App Router, TypeScript) + Supabase, made for the
**Vercel Hobby (free)** plan.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000  ·  admin at http://localhost:3000/admin
npm run build      # production build check
```

## Setup (Vishal — all by hand, never in chat, never commit `.env.local`)

1. Fill `.env.local` with the Supabase keys (see `.env.example`):
   `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`,
   `SUPABASE_JWKS_URL`, plus `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (same URL + publishable key),
   plus `ADMIN_EMAIL` (your admin login email — see below).
2. Run every file in `supabase/migrations/` in order, in the Supabase
   SQL Editor (the first one is the main schema; the two dated 20261205
   are small additions from the real build).
3. Storage buckets (private): `umang-photos`, `umang-documents`,
   `umang-verification`.
4. Admin account + Google Authenticator: follow
   **`docs/admin-auth-setup.md`** step by step.

## How it works

- Public site: homepage + one page per game (`/games/<slug>`) with the
  real registration form, and `/developer`.
- Registration: forms upload each participant's passport photo, college
  ID card photo and registration slip to the private buckets (photos are
  compressed in the browser first) and save rows via server code using
  the secret key. Team games: the captain registers the whole squad
  (Add Member, per-game squad limit), one Registration ID per team;
  individual games: one Enrollment ID per student
  (format `BUX-10001` — college code + serial number). Bhojpur is the
  host and never appears in registration or admin lists.
- Admin (`/admin`, no public link): Supabase Auth login + Google
  Authenticator (TOTP). Dashboard counts, college lists, Enrollment ID
  search, document checking with signed URLs, a separate **Mark as
  Verified** button, the unified Umang ID card with passport + live
  webcam photo, print = ID card only (blocked until the live photo is
  captured), and a full-list page that prints/saves as the Excel-style
  PDF. The panel reads ONLY real registrations — with zero registrations
  it shows a clean empty state; there is no sample data.

## Structure

- `src/app/` — pages + API routes (`(site)` public, `admin`, `api`)
- `src/components/` — site chrome, homepage, registration form, admin UI
- `src/lib/` — Supabase clients, colleges, admin data/guard, image compression
- `src/data/` — the approved design's content (games, colleges, copy)
- `public/` — photos (faculty, developer, logo, `design/` page images)
- `design/`, `localhost/` — the approved static design (kept for reference)
- `docs/` — admin panel spec + admin auth setup guide
- `supabase/migrations/` — database migrations (run by Vishal)
