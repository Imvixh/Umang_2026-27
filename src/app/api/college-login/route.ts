import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  accountByEmail,
  accountByUsername,
  collegeForAccount,
  organiserByEmail,
  organiserByUsername,
} from "@/lib/college-accounts";

export const runtime = "nodejs";

/**
 * College login (registration gate). The visitor types the college
 * USERNAME + password they received from their college; the username
 * maps to an internal Supabase Auth email (src/lib/college-accounts.ts)
 * and signInWithPassword sets the session cookies. The session then
 * unlocks every registration form, locked to that one college.
 *
 * The organiser's own master username (UMANGADMIN) is accepted here
 * too — it opens the forms with a college picker (all 6 colleges)
 * and may submit for any picked college, and is reported back with
 * { organiser: true } instead of a locked college.
 */
export async function POST(req: Request) {
  let body: { username?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Could not read the login details. Please try again." },
      { status: 400 },
    );
  }
  const typedUsername = String(body.username || "");
  // Accept EITHER the short username (GECBHOJPUR) or the full internal
  // email (gecbhojpur@umang.local) — colleges receive both forms.
  const account =
    accountByUsername(typedUsername) ?? accountByEmail(typedUsername);
  const organiser = account
    ? null
    : (organiserByUsername(typedUsername) ?? organiserByEmail(typedUsername));
  const password = String(body.password || "");
  if ((!account && !organiser) || !password) {
    return NextResponse.json(
      {
        error:
          "Username or password is incorrect. Please use the login given to your college.",
      },
      { status: 401 },
    );
  }
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Login is not available yet. Please try again later." },
      { status: 503 },
    );
  }
  const { error } = await supabase.auth.signInWithPassword({
    email: (account ?? organiser)!.email,
    password,
  });
  if (error) {
    return NextResponse.json(
      {
        error:
          "Username or password is incorrect. Please use the login given to your college.",
      },
      { status: 401 },
    );
  }
  if (organiser) {
    return NextResponse.json({
      username: organiser.username,
      organiser: true,
    });
  }
  const college = collegeForAccount(account!);
  return NextResponse.json({
    username: account!.username,
    collegeId: college.id,
    collegeName: college.name,
    collegeShort: college.short,
  });
}
