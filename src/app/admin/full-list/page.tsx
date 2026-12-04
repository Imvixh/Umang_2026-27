import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminEmail } from "@/lib/admin-guard";
import { getFullList } from "@/lib/admin-data";
import { serverConfigured } from "@/lib/config";
import PrintButton from "@/components/admin/PrintButton";

export const dynamic = "force-dynamic";

export default async function FullListPage() {
  if (!serverConfigured()) redirect("/admin");
  const admin = await getAdminEmail();
  if (!admin) redirect("/admin/login");

  const rows = await getFullList();

  return (
    <div className="adm-wrap" style={{ maxWidth: 1240 }}>
      <div className="adm-top">
        <div>
          <h1>Full Registration List</h1>
          <div className="sub">
            Umang 2026–27 · {rows?.length ?? 0} entries · Use the button to
            print or save this page as the full-list PDF.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="adm-btn line" href="/admin">
            &larr; Dashboard
          </Link>
          <PrintButton />
        </div>
      </div>

      {!rows ? (
        <div className="adm-error">Could not load the list from the database.</div>
      ) : rows.length === 0 ? (
        <div className="adm-empty">No registrations yet — the list is empty.</div>
      ) : (
        <div id="print-area" className="adm-card" style={{ overflowX: "auto" }}>
          <table className="adm-table">
            <thead>
              <tr>
                <th>Photo</th>
                <th>Enrollment ID</th>
                <th>Name</th>
                <th>College</th>
                <th>Game / Event</th>
                <th>Team Reg. ID</th>
                <th>Roll No.</th>
                <th>Reg. No.</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.enrollmentId}-${r.gameName}-${i}`}>
                  <td>
                    {r.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={r.photoUrl} alt={r.fullName} />
                    ) : (
                      "—"
                    )}
                  </td>
                  <td><b>{r.enrollmentId}</b></td>
                  <td>{r.fullName}</td>
                  <td>{r.collegeName}</td>
                  <td>
                    {r.gameName}
                    {r.eventName ? ` — ${r.eventName}` : ""}
                  </td>
                  <td>{r.teamRegistrationId || "—"}</td>
                  <td>{r.rollNumber}</td>
                  <td>{r.registrationNumber}</td>
                  <td>{r.mobile}</td>
                  <td>{r.email}</td>
                  <td>{r.status === "verified" ? "Verified" : "Pending"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
