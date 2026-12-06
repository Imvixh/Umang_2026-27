import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminEmail } from "@/lib/admin-guard";
import { getDashboardData } from "@/lib/admin-data";
import { getRegistrationOpenState } from "@/lib/settings";
import { missingServerKeys, serverConfigured } from "@/lib/config";
import { COLLEGES } from "@/lib/colleges";
import {
  RegistrationToggle,
  SearchBox,
  SignOutButton,
} from "@/components/admin/AdminWidgets";
import MfaSetup from "@/components/admin/MfaSetup";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  if (!serverConfigured()) {
    return (
      <div className="adm-wrap">
        <div className="adm-error">
          The admin panel cannot read the database yet — these keys are
          missing in .env.local: {missingServerKeys().join(", ")}. Fill them
          and restart the site.
        </div>
      </div>
    );
  }
  const admin = await getAdminEmail();
  if (!admin) redirect("/admin/login");

  const data = await getDashboardData();
  const registrationOpen = await getRegistrationOpenState();

  return (
    <div className="adm-wrap">
      <div className="adm-top">
        <div>
          <h1>Umang Admin — Dashboard</h1>
          <div className="sub">
            Verification desk · Signed in as {admin}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link className="adm-btn" href="/admin/full-list">
            Download Full List (PDF)
          </Link>
          <SignOutButton />
        </div>
      </div>

      <SearchBox autoFocus />

      <RegistrationToggle initialOpen={registrationOpen} />

      {!data ? (
        <div className="adm-error">
          Could not load data from the database. Check that the schema
          migration has been run in Supabase and the keys in .env.local are
          correct.
        </div>
      ) : (
        <>
          <div className="adm-stats">
            <div className="adm-stat">
              <div className="n">{data.totalStudents}</div>
              <div className="l">Total Students</div>
            </div>
            <div className="adm-stat">
              <div className="n">{data.collegesParticipated} / {COLLEGES.length}</div>
              <div className="l">Colleges Participated</div>
            </div>
            <div className="adm-stat">
              <div className="n">{data.totalTeams}</div>
              <div className="l">Total Teams</div>
            </div>
            <div className="adm-stat">
              <div className="n">{data.verifiedCount}</div>
              <div className="l">Verified Students</div>
            </div>
          </div>

          {data.totalStudents === 0 && (
            <div className="adm-empty">
              No registrations yet. As soon as students register through the
              game pages, their details will appear here automatically.
            </div>
          )}

          <div className="adm-colleges">
            {COLLEGES.map((c) => {
              const row = data.perCollege.find((p) => p.collegeId === c.id);
              return (
                <Link
                  key={c.code}
                  className="adm-college"
                  style={{ borderTopColor: c.accent }}
                  href={`/admin/college/${c.code}`}
                >
                  <h3>{c.name}</h3>
                  <div className="n">{row?.students ?? 0}</div>
                  <div className="l">
                    students · {row?.teams ?? 0} teams — tap to open the list
                  </div>
                </Link>
              );
            })}
          </div>

          <div className="adm-card">
            <h2>Participation by Game</h2>
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Game</th>
                  <th>Participants</th>
                  <th>Teams</th>
                </tr>
              </thead>
              <tbody>
                {data.perGame.map((g) => (
                  <tr key={g.slug}>
                    <td>{g.name}</td>
                    <td>{g.participants}</td>
                    <td>{g.teams}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <MfaSetup />
    </div>
  );
}
