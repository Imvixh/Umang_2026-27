import { NextResponse } from "next/server";
import { getAdminEmail } from "@/lib/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { collegeById } from "@/lib/colleges";

export const runtime = "nodejs";

/**
 * Lightweight student index for the admin search box (panel speed,
 * 2026-12-06): Enrollment ID + name + college code for every student
 * — a few tens of KB at fest scale. The search box fetches it once,
 * keeps it in memory on the desk machine and filters locally, so
 * finding a student feels instant instead of waiting on a page load.
 * Same admin guard as every other admin route; nothing here is
 * reachable without the admin session (+ TOTP).
 */
export async function GET() {
  const admin = await getAdminEmail();
  if (!admin) {
    return NextResponse.json({ error: "Not signed in as admin." }, { status: 401 });
  }
  const db = createAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Server not configured." }, { status: 503 });
  }
  const { data, error } = await db
    .from("students")
    .select("enrollment_id, full_name, college_id")
    .order("enrollment_id", { ascending: true });
  if (error || !data) {
    return NextResponse.json({ error: "Could not load the index." }, { status: 500 });
  }
  const students = data.map((s) => ({
    e: s.enrollment_id as string,
    n: s.full_name as string,
    c: collegeById(s.college_id as number)?.code ?? "",
  }));
  return NextResponse.json({ students });
}
