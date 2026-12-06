# Umang 2026-27 — College Login Accounts Setup

Registration on the website is gated by a **college login** (user's
design, 2026-12-06). The website itself is fully public — anyone can
read every page. Only the registration form on each game page is
behind a login:

- There is exactly **one login account per college** (6 accounts),
  plus **one master gate account for the organiser** (see below).
- A college's teachers/students receive that college's username +
  password from the organising team and log in from the login card
  that appears in place of the registration form.
- After login, **all** game forms open, and the college is **locked**
  to the logged-in account's college — there is no college dropdown.
- The server (`/api/register`) derives the college from the login
  session and rejects any submission without a gate session, so
  the lock cannot be bypassed from the browser.
- A small header badge shows the logged-in college, with a Logout
  button. The admin login (/admin) is completely separate and
  unchanged.

## The accounts

Usernames are what people type on the site. Internally each account
is a Supabase Auth **email + password** user; the email is the
username in lowercase on the reserved `@umang.local` domain (these
mailboxes do not exist — they are only login IDs).

| # | College | Username (typed on site) | Supabase Auth email (create this user) |
|---|---------|--------------------------|----------------------------------------|
| 1 | Government Engineering College, Bhojpur | `GECBHOJPUR` | `gecbhojpur@umang.local` |
| 2 | Government Engineering College, Buxar | `GECBUXAR` | `gecbuxar@umang.local` |
| 3 | Bakhtiyarpur College of Engineering | `BCEBAKHTIYARPUR` | `bcebakhtiyarpur@umang.local` |
| 4 | Government Engineering College, Kaimur | `GECKAIMUR` | `geckaimur@umang.local` |
| 5 | Shershah Engineering College, Sasaram | `SECSASARAM` | `secsasaram@umang.local` |
| 6 | Nalanda College of Engineering, Chandi | `NCECHANDI` | `ncechandi@umang.local` |

### The 7th account — organiser master login (only for Vishal)

| Who | Username (typed on site) | Supabase Auth email (create this user) |
|-----|--------------------------|----------------------------------------|
| Organiser (Vishal) — NOT a college | `UMANGADMIN` | `umangadmin@umang.local` |

- This is the organiser's **master gate login**, only for opening the
  registration process and testing the complete flow himself. It is
  **never** shared with any college.
- It is tied to **no college**: after login, every game form opens
  with a **college picker** (all 6 colleges, Bhojpur by default), and
  a submission from this login is **accepted and recorded for
  whichever college is picked** — so a test registration lands in the
  real data of that college. Use it carefully.
- The header badge shows **Organiser** with a Logout button while
  this login is active.
- It has **no /admin access** — the admin panel stays on the separate
  admin account (ADMIN_EMAIL + TOTP) exactly as before.

**Passwords:** use the passwords from the credentials file delivered
separately (`college-login-credentials.txt` — given to Vishal only).
Passwords are **never** written in this repo, in code, or in docs.

The mapping above is also the single source of truth in code:
`src/lib/college-accounts.ts`.

## Create the accounts (Supabase dashboard — one time, ~5 minutes)

Do this once, after the login-gate code is deployed:

1. Open the Supabase project → **Authentication** → **Users**.
2. Click **Add user** → **Create new user**.
3. Enter the **email** from the table above (e.g.
   `gecbhojpur@umang.local`).
4. Enter that college's **password** from the credentials file
   (type it exactly — all capital letters).
5. Turn ON **Auto Confirm User** (important — otherwise the account
   cannot log in until "confirmed", and there is no real mailbox to
   confirm from).
6. Click **Create user**.
7. Repeat for all **7 users** — the 6 colleges plus the organiser
   master login (`umangadmin@umang.local`, password from the same
   credentials file).
8. Test: open the live site, go to any game page, and log in on the
   registration card with a college username + password. The form
   should open with that college's name locked at the top, and the
   header should show the college name with a Logout button. Then log
   in once as `UMANGADMIN` and confirm the form opens with a college
   picker and the header shows **Organiser**.

Notes:

- Do **not** give these accounts any admin role. Admin access stays
  with the separate admin account (ADMIN_EMAIL + TOTP) only.
- Never share the `UMANGADMIN` login with any college — it can
  register for **any** college, so it stays with the organiser only.
- If a password leaks, change just that college's password in the
  same Authentication → Users screen and inform that college.
- The registration Open/Close toggle in the admin dashboard works
  independently of this gate: when registration is closed, the closed
  notice shows instead of the login card/form.
