/** Instant shell while a college's student list loads. */
export default function CollegeLoading() {
  return (
    <div className="adm-wrap" aria-busy="true">
      <div className="adm-skel" style={{ height: 34, width: "50%", marginBottom: 18 }} />
      <div className="adm-skel" style={{ height: 46, marginBottom: 16 }} />
      <div className="adm-skel" style={{ height: 320 }} />
      <p className="adm-loading-note">Loading the student list…</p>
    </div>
  );
}
