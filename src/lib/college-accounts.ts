// College login accounts — the registration gate (user's design,
// 2026-12-06). Exactly ONE Supabase Auth account per participating
// college. Colleges receive their username + password from the
// organising team; students/teachers of that college log in with it
// before any registration form opens, and every form is then locked
// to that college.
//
// Usernames are what people type. Supabase Auth works on emails, so
// each username maps to an internal email on the reserved ".local"
// domain:  username.toLowerCase() + "@umang.local". These mailboxes
// do not exist and never receive mail — they are only login IDs.
// The 6 accounts are created by the organiser in the Supabase
// dashboard (see docs/college-login-setup.md) using the passwords
// from the separately delivered credentials file. NO password is
// ever stored in code, config or git.
//
// This module is the single source of truth for the mapping:
// username / email -> college (ids from src/lib/colleges.ts).
//
// There is also ONE extra gate account that is NOT a college account:
// the organiser's own MASTER gate login (UMANGADMIN, added
// 2026-12-06). It exists so the organiser can open every registration
// form and test the complete flow himself, without borrowing a
// college's login. It is tied to no college — the form shows a
// college picker in this mode, and /api/register accepts its
// submissions for whichever college is picked (user-confirmed: full
// access, so he can test end to end). It has NO access to /admin
// (admin stays ADMIN_EMAIL + TOTP only, fully separate).

import { collegeById, type College } from "./colleges";

export interface CollegeAccount {
  /** Typed at the login card, e.g. "GECBHOJPUR" (case-insensitive). */
  username: string;
  /** Internal Supabase Auth email for this account. */
  email: string;
  /** College this account is locked to (src/lib/colleges.ts id). */
  collegeId: number;
}

export const COLLEGE_ACCOUNTS: CollegeAccount[] = [
  { username: "GECBHOJPUR", email: "gecbhojpur@umang.local", collegeId: 1 },
  { username: "GECBUXAR", email: "gecbuxar@umang.local", collegeId: 2 },
  { username: "BCEBAKHTIYARPUR", email: "bcebakhtiyarpur@umang.local", collegeId: 3 },
  { username: "GECKAIMUR", email: "geckaimur@umang.local", collegeId: 4 },
  { username: "SECSASARAM", email: "secsasaram@umang.local", collegeId: 5 },
  { username: "NCECHANDI", email: "ncechandi@umang.local", collegeId: 6 },
];

export function accountByUsername(username: string): CollegeAccount | null {
  const u = (username || "").trim().toUpperCase();
  return COLLEGE_ACCOUNTS.find((a) => a.username === u) ?? null;
}

export function accountByEmail(email: string): CollegeAccount | null {
  const e = (email || "").trim().toLowerCase();
  return COLLEGE_ACCOUNTS.find((a) => a.email === e) ?? null;
}

export function collegeForAccount(account: CollegeAccount): College {
  return collegeById(account.collegeId)!;
}

/**
 * The organiser's master gate account — the 7th gate login, for the
 * organiser ONLY (never shared with any college). Deliberately kept
 * OUT of COLLEGE_ACCOUNTS: it has no fixed collegeId. In /api/register
 * it is the one account whose college comes from the form's college
 * picker instead of from the session.
 */
export interface OrganiserAccount {
  /** Typed at the login card: "UMANGADMIN" (case-insensitive). */
  username: string;
  /** Internal Supabase Auth email for this account. */
  email: string;
}

export const ORGANISER_ACCOUNT: OrganiserAccount = {
  username: "UMANGADMIN",
  email: "umangadmin@umang.local",
};

export function organiserByUsername(username: string): OrganiserAccount | null {
  const u = (username || "").trim().toUpperCase();
  return u === ORGANISER_ACCOUNT.username ? ORGANISER_ACCOUNT : null;
}

export function organiserByEmail(email: string): OrganiserAccount | null {
  const e = (email || "").trim().toLowerCase();
  return e === ORGANISER_ACCOUNT.email ? ORGANISER_ACCOUNT : null;
}
