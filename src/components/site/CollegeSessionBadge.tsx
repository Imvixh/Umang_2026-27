"use client";

import { useEffect, useState } from "react";
import { clearGateLocal } from "@/lib/gate-local";
import type { CollegeSessionInfo } from "./CollegeLoginCard";

/**
 * Header indicator shown only while a gate account is logged in:
 * the college name + a small Logout button — or "Organiser" for the
 * organiser's master gate login (UMANGADMIN). Logging out returns
 * every registration form to the login gate. Renders nothing when
 * logged out (the public site must not look gated).
 */
export default function CollegeSessionBadge() {
  const [college, setCollege] = useState<CollegeSessionInfo | null>(null);
  const [organiser, setOrganiser] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () =>
      fetch("/api/college-session", { cache: "no-store" })
        .then((r) => r.json())
        .then(
          (d: { college?: CollegeSessionInfo | null; organiser?: boolean }) => {
            if (!alive) return;
            setCollege(d?.college ?? null);
            setOrganiser(!!d?.organiser);
          },
        )
        .catch(() => {});
    load();
    // Another tab / the login card may have changed the session.
    window.addEventListener("focus", load);
    return () => {
      alive = false;
      window.removeEventListener("focus", load);
    };
  }, []);

  if (!college && !organiser) return null;

  async function logout() {
    setBusy(true);
    // Drop the guard's local login signal first, so the gate is
    // closed again from this moment (the server sign-out below
    // clears the actual session cookies).
    clearGateLocal();
    try {
      await fetch("/api/college-logout", { method: "POST" });
    } catch {
      // Even on a network error, drop the local indicator and reload
      // so the forms return to the gated state.
    }
    window.location.reload();
  }

  return (
    <span className="college-badge">
      <span
        className="college-badge-name"
        title={college ? college.name : "Organiser master login (UMANGADMIN)"}
      >
        {college ? college.short : "Organiser"}
      </span>
      <button
        type="button"
        className="college-badge-btn"
        onClick={logout}
        disabled={busy}
      >
        {busy ? "…" : "Logout"}
      </button>
    </span>
  );
}
