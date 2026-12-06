import { NextResponse } from "next/server";
import { getGateSession } from "@/lib/college-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Who is logged in at the registration gate right now? Returns the
 * locked college for the form/header, { organiser: true } for the
 * organiser's master gate login (UMANGADMIN — forms open with a
 * college picker, no locked college), or { college: null } when
 * logged out. The admin session is neither and returns null here.
 */
export async function GET() {
  const session = await getGateSession();
  if (!session) return NextResponse.json({ college: null });
  if (session.kind === "organiser") {
    return NextResponse.json({
      college: null,
      organiser: true,
      username: session.account.username,
    });
  }
  return NextResponse.json({
    college: {
      id: session.college.id,
      name: session.college.name,
      short: session.college.short,
    },
    username: session.account.username,
  });
}
