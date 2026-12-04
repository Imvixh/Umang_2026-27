# Umang Admin — Login & Google Authenticator (TOTP) Setup

The admin panel lives at **`/admin`** (no link to it anywhere on the public
site). Access is controlled by **Supabase Auth**: email + password first,
then a 6-digit code from **Google Authenticator** (TOTP MFA). Only you
(Vishal) should have the admin account. Your password is never written in
chat, code, GitHub, or this document — you set it yourself in the Supabase
dashboard, exactly like your Supabase keys.

Do these steps once, in order.

---

## Step 1 — Create your admin user (Supabase Dashboard)

1. Open your Supabase project → **Authentication** → **Users**.
2. Click **Add user → Create new user**.
3. Enter **your own email** and **a strong password that you choose**.
   (Tick "Auto Confirm User" if that option appears.)
4. Create the user. This email + password is your admin login.

> There is no username in this system — Supabase Auth works with
> **email + password**. The email you use here is the admin identity.

## Step 2 — Tell the website which email is the admin

In the project's `.env.local` (and later in the Vercel project's
Environment Variables when you deploy), add one line:

```
ADMIN_EMAIL=<the same email you used in Step 1>
```

The app checks this: even if some other account somehow signed in, only
the session whose email matches `ADMIN_EMAIL` can open the admin data.
(If `ADMIN_EMAIL` is left empty, any signed-in Supabase user of this
project is treated as admin — so do fill it.)

Also make sure the other keys in `.env.local` are filled — especially
`SUPABASE_SECRET_KEY`, which the admin panel and the registration forms
use on the server. Names only, as always; never share the values.

## Step 3 — Run the two extra database migrations (SQL Editor)

The real build added two small migrations after the main schema. Run each
file's contents once in **Supabase Dashboard → SQL Editor**:

1. `supabase/migrations/20261205000002_enrollment_counters.sql`
   — hands out Enrollment ID numbers per college (BUX-10001, BKT-10001…)
   so two students can never get the same number, plus team Registration
   ID numbers.
2. `supabase/migrations/20261205000003_culture_event.sql`
   — adds the Culture & Arts "Select Event" column on team records.

(Registration still works before these are run — the app has fallbacks —
but run them for clean serial IDs.)

## Step 4 — First login

1. Open the site and go to **`/admin`** (type it in the address bar —
   there is deliberately no link).
2. Sign in with the email + password from Step 1.
3. You land on the dashboard. At the bottom there is a card:
   **"Two-Step Verification (Google Authenticator) — NOT set up yet"**.

## Step 5 — Link Google Authenticator (one time)

1. On that dashboard card, click **Set Up Google Authenticator**.
2. A **QR code** appears. Open **Google Authenticator** on your phone →
   **+** → **Scan a QR code** → scan it. (If scanning is not possible,
   choose "Enter a setup key" in the app and type the key shown under
   the QR code.)
3. The app now shows a 6-digit code for "Umang Admin". Type that code
   into the box on the dashboard and click **Confirm & Turn On**.
4. Status changes to **ON**. Done — this linking stays saved in Supabase;
   you never scan again unless you change phones (then repeat Step 5
   after removing the old factor — ask Muse if that day comes).

## Step 6 — Every login after that

1. Go to `/admin`, enter email + password.
2. The site then asks for the **6-digit code** from Google Authenticator.
3. Enter the current code → dashboard opens.

**How the app enforces it (already coded):**
- Password login gives a basic session (aal1). If your account has a
  verified authenticator factor, the app requires the TOTP step-up (aal2)
  before any admin page or admin API will serve data — a password-only
  session is turned away.
- All admin data reads/writes go through server code that re-checks the
  session, the `ADMIN_EMAIL` match, and the MFA level on every request.
- If you ever lose the phone, the recovery path is: Supabase Dashboard →
  Authentication → Users → your user → remove the MFA factor, then log in
  with the password and repeat Step 5 with the new phone.

## Notes

- Keep **Supabase Auth → Settings → "Enable MFA" / TOTP** at its default
  (TOTP enrollment is allowed by default in Supabase; nothing extra to
  switch on for this flow).
- Never create extra users in Authentication → Users unless that person
  is also meant to run the verification desk.
