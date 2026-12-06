import { NextResponse } from "next/server";
import { getRegistrationOpen } from "@/lib/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Public read of the registration switch, used by the game-page forms to
 * swap themselves for a "Registration Closed" notice. Fail-open: any
 * problem reading the setting reports open (see src/lib/settings.ts).
 */
export async function GET() {
  const open = await getRegistrationOpen();
  return NextResponse.json(
    { open },
    { headers: { "Cache-Control": "no-store" } },
  );
}
