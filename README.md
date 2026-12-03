# Umang 2026-27

Inter-college fest registration site for GEC Bhojpur — 6 colleges.
Final homepage design: Design 3 — Premium Dark (navy-black #0a1730, red-orange / gold / teal).

## Stack
- Next.js + Vercel (hosting)
- Supabase — Postgres database + Storage for photos/documents

## Setup (Vishal)
1. Create a Supabase project.
2. Create a GitHub repository and connect it here.
3. Fill `.env.local` yourself (never in chat, never commit it):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` (public / anon key)
   - `SUPABASE_SERVICE_ROLE_KEY` (secret key)
   Values: Supabase dashboard > Settings > API.

## Structure
- `src/app/` — pages (homepage, game pages, admin)
- `src/components/` — shared UI
- `src/lib/supabase/` — Supabase client
- `public/` — static assets
- `supabase/migrations/` — database migrations

Design for homepage / individual sports pages is not fully cleared yet — Vishal had no time to review in detail (2026-12-04). Design 3 is the chosen base.
