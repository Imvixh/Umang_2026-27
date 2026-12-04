import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminEmail } from "@/lib/admin-guard";
import { getStudentDetail } from "@/lib/admin-data";
import { serverConfigured } from "@/lib/config";
import { SignOutButton } from "@/components/admin/AdminWidgets";
import StudentDesk from "@/components/admin/StudentDesk";

export const dynamic = "force-dynamic";

export default async function StudentPage({
  params,
}: {
  params: Promise<{ enrollmentId: string }>;
}) {
  const { enrollmentId } = await params;
  const eid = decodeURIComponent(enrollmentId).toUpperCase();
  if (!serverConfigured()) redirect("/admin");
  const admin = await getAdminEmail();
  if (!admin) redirect("/admin/login");

  const detail = await getStudentDetail(eid);

  return (
    <div className="adm-wrap">
      <div className="adm-top">
        <div>
          <h1>Verification Desk</h1>
          <div className="sub">Enrollment ID: {eid}</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="adm-btn line" href="/admin">
            &larr; Dashboard
          </Link>
          <SignOutButton />
        </div>
      </div>

      {!detail ? (
        <div className="adm-empty">
          No student found with Enrollment ID <b>{eid}</b>. Please check the
          ID and search again from the dashboard.
        </div>
      ) : (
        <StudentDesk detail={detail} />
      )}
    </div>
  );
}
