import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAdminEmail } from "@/lib/admin-guard";
import { getCollegeStudents } from "@/lib/admin-data";
import { collegeByCode } from "@/lib/colleges";
import { serverConfigured } from "@/lib/config";
import { SearchBox, SignOutButton } from "@/components/admin/AdminWidgets";

export const dynamic = "force-dynamic";

export default async function CollegePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const college = collegeByCode(code);
  if (!college) notFound();
  if (!serverConfigured()) redirect("/admin");
  const admin = await getAdminEmail();
  if (!admin) redirect("/admin/login");

  const students = await getCollegeStudents(college.id);

  return (
    <div className="adm-wrap">
      <div className="adm-top">
        <div>
          <h1>{college.name}</h1>
          <div className="sub">
            {students?.length ?? 0} registered students · Enrollment ID
            prefix {college.code}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="adm-btn line" href="/admin">
            &larr; Dashboard
          </Link>
          <SignOutButton />
        </div>
      </div>

      <SearchBox autoFocus />

      {!students ? (
        <div className="adm-error">Could not load this college&apos;s list from the database.</div>
      ) : students.length === 0 ? (
        <div className="adm-empty">
          No registrations from this college yet.
        </div>
      ) : (
        <div className="adm-card">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Enrollment ID</th>
                <th>Name</th>
                <th>Game(s)</th>
                <th>Roll No.</th>
                <th>Phone</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>
                    <b>{s.enrollment_id}</b>
                  </td>
                  <td>{s.full_name}</td>
                  <td>{s.games.join(", ")}</td>
                  <td>{s.roll_number}</td>
                  <td>{s.mobile}</td>
                  <td>
                    {s.status === "verified" ? (
                      <b style={{ color: "#15803d" }}>Verified</b>
                    ) : (
                      "Pending"
                    )}
                  </td>
                  <td>
                    <Link
                      className="adm-btn line"
                      href={`/admin/student/${s.enrollment_id}`}
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
