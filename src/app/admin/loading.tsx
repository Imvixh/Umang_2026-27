/** Instant shell while the dashboard data loads (panel speed,
 *  2026-12-06): the click feels immediate and Next can prefetch this
 *  shell for the dynamic admin routes. */
export default function AdminLoading() {
  return (
    <div className="adm-wrap" aria-busy="true">
      <div className="adm-skel" style={{ height: 34, width: "55%", marginBottom: 18 }} />
      <div className="adm-skel" style={{ height: 46, marginBottom: 16 }} />
      <div className="adm-stats">
        {[0, 1, 2, 3].map((i) => (
          <div className="adm-skel" key={i} style={{ height: 86 }} />
        ))}
      </div>
      <div className="adm-skel" style={{ height: 190 }} />
      <p className="adm-loading-note">Loading…</p>
    </div>
  );
}
