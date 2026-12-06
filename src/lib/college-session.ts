import "server-only";
import { createClient } from "./supabase/server";
import {
  accountByEmail,
  collegeForAccount,
  organiserByEmail,
  type CollegeAccount,
  type OrganiserAccount,
} from "./college-accounts";
import type { College } from "./colleges";

export interface CollegeSession {
  account: CollegeAccount;
  college: College;
}

/**
 * The college login attached to the current request, if any.
 * A session counts as a COLLEGE session only when its email is one
 * of the 6 college accounts — the admin's session (ADMIN_EMAIL) is
 * deliberately NOT a college session, and a college session is never
 * an admin session (see src/lib/admin-guard.ts). The organiser's
 * checking account (UMANGADMIN) is not a college session either —
 * see getOrganiserSession / getGateSession below.
 */
export async function getCollegeSession(): Promise<CollegeSession | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;
  const account = accountByEmail(user.email);
  if (!account) return null;
  return { account, college: collegeForAccount(account) };
}

/**
 * The organiser's MASTER gate session (UMANGADMIN), if the current
 * request carries one. Kept fully separate from getCollegeSession:
 * the master account is never a college session (it is not in
 * COLLEGE_ACCOUNTS) and never an admin session (admin is ADMIN_EMAIL
 * + TOTP via src/lib/admin-guard.ts). It opens every registration
 * form with a college picker, and /api/register accepts its
 * submissions for the picked college — the organiser testing the
 * complete flow for every college himself.
 */
export async function getOrganiserSession(): Promise<OrganiserAccount | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;
  return organiserByEmail(user.email);
}

/** Any gate session attached to the current request. */
export type GateSession =
  | { kind: "college"; account: CollegeAccount; college: College }
  | { kind: "organiser"; account: OrganiserAccount };

export async function getGateSession(): Promise<GateSession | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;
  const organiser = organiserByEmail(user.email);
  if (organiser) return { kind: "organiser", account: organiser };
  const account = accountByEmail(user.email);
  if (!account) return null;
  return { kind: "college", account, college: collegeForAccount(account) };
}
