/** Instant shell while a student's desk page loads. */
export default function StudentLoading() {
  return (
    <div className="adm-wrap" aria-busy="true">
      <div className="adm-skel" style={{ height: 34, width: "45%", marginBottom: 18 }} />
      <div className="adm-skel" style={{ height: 170, marginBottom: 16 }} />
      <div className="adm-skel" style={{ height: 240, marginBottom: 16 }} />
      <div className="adm-skel" style={{ height: 300 }} />
      <p className="adm-loading-note">Loading student…</p>
    </div>
  );
}
