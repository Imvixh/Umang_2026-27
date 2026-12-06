# Umang 2026-27 — Admin Panel & Verification Desk Spec

Noted down from Vishal Kumar's instructions on 2026-12-05. Changes will be made
one by one from this list. The public site stays as it is — this spec is only
for the admin side.

## 1. Access & Security
- The admin panel opens only at the `/admin` path of the site URL
  (whatever host is used — GitHub, Cloudflare or Vercel).
- Login is required: username + password + Google Authenticator (TOTP) code.
  Only Vishal Kumar should be able to open the admin panel.
- No public link to the admin panel anywhere on the homepage or game pages.
- Note: in the design preview the login screen is only visual. Real
  password + TOTP security will be wired in the actual build
  (Next.js + Supabase).

## 2. Enrollment ID Format (decided)
- Format: 3-letter college code + dash + a unique number.
  Examples: `BUX-10241`, `BKT-30715`.
- Every student's Enrollment ID is unique — no two students ever share one.
- College codes given by Vishal: Buxar = **BUX**, Bakhtiyarpur = **BKT**.
- Sample codes used in the design for the other colleges
  (PENDING Vishal's confirmation): Kaimur = KMR, Sasaram = SSR,
  Chandi = CHN. Bhojpur = **BHP** (added 2026-12-06 — see 2B below).

## 2A. CORRECTION — Bhojpur does NOT participate (2026-12-05)
- Government Engineering College, Bhojpur is the HOST college. Its
  students do NOT register and do NOT participate.
- So Bhojpur is removed from every REGISTRATION-related place:
  - Admin dashboard: no Bhojpur college card/column. Only 5
    participating colleges: Buxar, Bakhtiyarpur, Kaimur, Sasaram, Chandi.
  - Every registration form's college dropdown: Bhojpur is NOT an option.
- Bhojpur STAYS on the public homepage as the host (colleges carousel
  Host card, "Organised by GEC Bhojpur", ID card header) — that is
  showcase, not registration.

## 2B. REVERSAL — Bhojpur DOES participate (2026-12-06, supersedes 2A)
- The user reversed 2A the next day and called it his own mistake:
  GEC Bhojpur students now register through the portal for ALL games,
  like the other five colleges. Bhojpur remains the host (homepage
  Host card/badge unchanged).
- Bhojpur is back in every registration form's college dropdown, the
  admin dashboard shows 6 college cards, and its Enrollment ID prefix
  is **BHP** (BHP-10001, ...). The enrollment counter row is created
  automatically by next_enrollment_number() on first use (migration
  20261206000007 pre-creates it, idempotent).

## 3. Dashboard (overview at a glance)
- Design: SIMPLE, mostly black & white. The admin page is a working tool
  that only the admin sees — no fancy/premium styling.
- The six college cards may each use a different accent colour so colleges
  are easy to tell apart.
- From the dashboard alone it must be clear:
  - Total registered students
  - How many colleges have participated (of 6 — Bhojpur is the host
    AND a participant since 2026-12-06)
  - Per-college registration counts (each college card)
  - Per-game participation — how many participants/teams in Cricket,
    how many in Kabaddi, and so on for all 9 games
  - Total teams
- The dashboard also carries the Enrollment ID search box and the
  "Download Full List (PDF)" button (see point 8).

## 4. Search
- Students are searched by Enrollment ID (the main search).
- Clicking a college card on the dashboard opens that college's student
  list with the Enrollment ID search; searching an ID opens that
  student's full detail page.

## 5. Student Detail & Document Verification
- The detail page shows ALL student details: name, roll number, email ID,
  phone number, college, game/event, Enrollment ID.
- It also shows the three documents the student submitted, each openable
  large for verification:
  1. Passport-size photo
  2. College ID card photo
  3. Registration slip
- After checking the documents, a "Proceed" button continues the flow.

## 6. ID Card, Live Photo & Print
- Proceed opens the student's Umang ID card in EXACTLY the same format as
  the approved sample ID card on the homepage — the student's uploaded
  passport photo in its slot, the live-photo slot empty.
- A "Capture Live Photo" button opens the laptop webcam; capturing the
  photo attaches it into the ID card's live-photo slot (with Retake).
- A "Print" button prints ONE page: the ID card (both photos) + the
  student's full details (name, email ID, phone number, college,
  Enrollment ID).
- Below the ID card on the printed page: the participant declaration —
  11 numbered conditions + consent paragraph, with a blank
  "Date: ___" line (filled by hand), "Place: Government Engineering
  College Bhojpur", a Signature line on the RIGHT side, and the footer
  "UMANG 2026–27 Organising Committee / Government Engineering College
  Bhojpur / Patna Division, Bihar". WORDING FINAL — dictated verbatim
  by Vishal on 2026-12-06 and stored in docs/id-card-disclaimer.md;
  it prints below EVERY ID card (single print and every team-print
  page). Do not reword it.
- "Mark as Verified" stays a separate action — printing alone never
  marks a student verified.

## 7. (Reserved — verified list / counts update on the dashboard
  as verification proceeds on fest day.)

## 8. Full List PDF Export
- One button on the dashboard downloads the FULL list of all registered
  students (400–500) as a single PDF.
- Excel-sheet-style table: one row per student, with the student's photo
  beside the details — Enrollment ID, name, college, game, roll number,
  phone number, email ID.

## 9. Detailed Flows (noted 2026-12-05, before designing further)

### Flow A — Verification desk: search to print-out (fest day)
1. Admin opens `/admin` and logs in (password + Google Authenticator code).
2. Dashboard opens: totals, 5 college cards, per-game counts.
3. A student arrives and tells his college (e.g. Buxar). Admin clicks the
   Buxar card on the dashboard.
4. That college's student list opens, with the Enrollment ID search box
   on top.
5. Admin types the student's Enrollment ID → the student's full detail
   page opens (name, roll number, email, phone, college, game,
   Enrollment ID).
6. Admin clicks each submitted document to view it large, one by one —
   college ID card photo, registration slip, passport-size photo — and
   verifies each against the student standing in front of him.
7. Admin clicks "Proceed".
8. The student's Umang ID card opens (same sample format), with his
   uploaded passport photo already in its slot.
9. Admin clicks "Capture Live Photo" → webcam preview opens → Capture →
   the live photo attaches into the ID card's live-photo slot, beside
   the passport photo. (Retake if needed.)
10. Admin clicks "Print" → one page prints: the ID card (both photos,
    with all details on the card) + the 11-point declaration below it
    (docs/id-card-disclaimer.md) with Date / Place / Signature lines —
    the student signs the printed sheet at the desk.
11. The student is marked "Verified" via the separate "Mark as
    Verified" button; admin moves to the next student.

### Flow A2 — Team verification from the captain (2026-12-06)
1. A team captain arrives with his Enrollment ID. Admin searches it —
   the captain's detail page opens as in Flow A, and additionally
   shows his TEAM for that game: every member he registered, with
   name, Enrollment ID, verified status and live-photo status.
2. Admin opens each member from the team list (their own detail page)
   and verifies them one by one — documents, "Mark as Verified",
   live photo capture — exactly like an individual student. Searching
   any single member's Enrollment ID directly also keeps working.
3. Back on the captain's page, "Print Team ID Cards" prints the whole
   team (captain + every member) in ONE print job — one page per
   student, ID card on top + the declaration below. Team print stays
   blocked until EVERY student being printed has a live photo.

### Flow B — Full list download (after registration closes)
- Registration will close around 12–13 December 2026. On the 13th,
  Vishal will download the complete list.
1. Admin logs in → dashboard.
2. Clicks "Download Full List (PDF)".
3. One PDF is generated with ALL registered students (expected 400–500):
   an Excel-sheet-style table, one row per student — photo beside
   Enrollment ID, name, college, game, roll number, phone, email.
4. The same view can also be printed directly from the browser.

### Flow C — Dashboard at a glance
- Top row: big-number stat cards — Total Students, Colleges Participated
  (of 6), Total Teams, Total Games.
- Middle: one card per participating college (6), each with its own
  colour — registered students + teams from that college. Clicking a
  card goes to Flow A, step 3.
- Below: one row/card per game (9) — teams + participants in that game.
- Enrollment ID search box stays visible on the dashboard itself too,
  so a student can also be searched directly without picking a college.

## Open items (only Vishal can decide)
- [ ] Confirm the 3 remaining college codes: KMR, SSR, CHN.
- [x] DECIDED (2026-12-06): the printed declaration below the ID card —
      11 points verbatim, stored in docs/id-card-disclaimer.md.
- [ ] Admin login credentials + TOTP setup — at real-build time.
- [x] CONFIRMED (2026-12-05): Bhojpur removal is for registration/admin
      only; the homepage keeps Bhojpur as Host College. Reason: Bhojpur
      will represent its team directly — it does not need registration.

## 10. Updates (2026-12-06, user-dictated)
- **Member emails:** after a team-game registration, EVERY participant
  (captain + all members) receives the standard Enrollment ID email at
  their own email address with their OWN Enrollment ID; the captain's
  mail additionally carries the team Registration ID + full team list.
  A mail failure never fails the registration.
- **Team verification from the captain:** see Flow A2 above. The
  individual path (search any one member's Enrollment ID) is unchanged.
- **Printed declaration:** the 11-point declaration
  (docs/id-card-disclaimer.md) prints below every ID card.
- **College login gate (2026-12-06):** public registration forms no
  longer have a college dropdown. A visitor must first log in with
  one of the 6 per-college accounts (see docs/college-login-setup.md);
  the form then opens locked to that college, and /api/register
  derives the college from the session server-side (401 without a
  college session, 403 on a college mismatch). The website itself
  stays fully public — only the registration form is gated. Admin
  access is unchanged and separate (ADMIN_EMAIL + TOTP); college
  accounts have no admin access.

## Status
- 2026-12-05: First design version of the admin panel is being built in
  the Design 3 preview from this spec (simple black & white admin theme,
  colourful college cards, Bhojpur removed from admin + registration
  dropdowns). Further changes will be made one by one from this list
  after Vishal reviews it.
- After the design is approved: prepare a localhost version in the
  project folder so Vishal can run it himself in VS Code (localhost)
  and verify the full flow on his own laptop.
