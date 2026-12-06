import { NextResponse } from "next/server";
import { getAdminEmail } from "@/lib/admin-guard";
import { setRegistrationOpen } from "@/lib/settings";

export const runtime = "nodejs";

/**
 * The admin dashboard's Registration Open / Close toggle. Admin session
 * (with MFA) required, same guard as the other admin actions.
 */
export async function POST(req: Request) {
  const admin = await getAdminEmail();
  if (!admin) {
    return NextResponse.json({ error: "Not signed in as admin." }, { status: 401 });
  }
  const { open } = (await req.json().catch(() => ({}))) as { open?: unknown };
  if (typeof open !== "boolean") {
    return NextResponse.json({ error: "Missing open state." }, { status: 400 });
  }
  const error = await setRegistrationOpen(open);
  if (error) {
    return NextResponse.json(
      {
        error:
          "Could not save the setting (" +
          error +
          "). If this is the first time, run migration 20261206000008_site_settings.sql in the Supabase SQL Editor.",
      },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, open });
}
