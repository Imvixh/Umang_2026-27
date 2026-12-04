import { NextResponse } from "next/server";
import { getAdminEmail } from "@/lib/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/** Marks a student Verified (the separate Mark as Verified action). */
export async function POST(req: Request) {
  const admin = await getAdminEmail();
  if (!admin) {
    return NextResponse.json({ error: "Not signed in as admin." }, { status: 401 });
  }
  const db = createAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Server not configured." }, { status: 503 });
  }
  const { enrollmentId } = (await req.json().catch(() => ({}))) as {
    enrollmentId?: string;
  };
  if (!enrollmentId) {
    return NextResponse.json({ error: "Missing Enrollment ID." }, { status: 400 });
  }
  const { data: student } = await db
    .from("students")
    .select("id")
    .eq("enrollment_id", enrollmentId.trim().toUpperCase())
    .maybeSingle();
  if (!student) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }
  const { error } = await db.from("verifications").upsert(
    {
      student_id: student.id,
      status: "verified",
      verified_at: new Date().toISOString(),
      verified_by: admin,
    },
    { onConflict: "student_id" },
  );
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
