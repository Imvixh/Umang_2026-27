import { NextResponse } from "next/server";
import { getAdminEmail } from "@/lib/admin-guard";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

/** Saves the webcam live photo for a student into umang-verification. */
export async function POST(req: Request) {
  const admin = await getAdminEmail();
  if (!admin) {
    return NextResponse.json({ error: "Not signed in as admin." }, { status: 401 });
  }
  const db = createAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Server not configured." }, { status: 503 });
  }
  const form = await req.formData().catch(() => null);
  const enrollmentId = form?.get("enrollmentId");
  const photo = form?.get("photo");
  if (typeof enrollmentId !== "string" || !(photo instanceof File)) {
    return NextResponse.json({ error: "Missing photo or Enrollment ID." }, { status: 400 });
  }
  const { data: student } = await db
    .from("students")
    .select("id")
    .eq("enrollment_id", enrollmentId.trim().toUpperCase())
    .maybeSingle();
  if (!student) {
    return NextResponse.json({ error: "Student not found." }, { status: 404 });
  }
  const path = `live/${student.id}.jpg`;
  const buf = Buffer.from(await photo.arrayBuffer());
  const { error: upErr } = await db.storage
    .from("umang-verification")
    .upload(path, buf, { contentType: "image/jpeg", upsert: true });
  if (upErr) {
    return NextResponse.json({ error: upErr.message }, { status: 500 });
  }
  const { error } = await db.from("verifications").upsert(
    { student_id: student.id, live_photo_path: path },
    { onConflict: "student_id" },
  );
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const { data: signed } = await db.storage
    .from("umang-verification")
    .createSignedUrl(path, 60 * 60);
  return NextResponse.json({ ok: true, url: signed?.signedUrl ?? null });
}
