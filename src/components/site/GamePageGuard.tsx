"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Direct-URL guard for game pages (user's final flow, 2026-12-06):
 * a logged-out visitor who lands straight on a game page URL must
 * not be able to use the page. While the gate session is checked,
 * the page is covered by the blur overlay (no card — the login
 * popup lives on the homepage now). Then:
 *  - a college / organiser session exists → the cover lifts and
 *    the page is used normally;
 *  - registration is closed → the cover lifts too; the form
 *    section's "Registration Closed" notice stays in charge;
 *  - logged out + registration open → redirect to the homepage
 *    with the login popup auto-opened (/?login=1, plus a
 *    sessionStorage flag as a backup signal). The cover stays up
 *    until the navigation completes, so the page never flashes
 *    usable.
 */
export default function GamePageGuard() {
  const router = useRouter();
  const [cover, setCover] = useState(true);

  useEffect(() => {
    let alive = true;
    Promise.all([
      fetch("/api/registration-status", { cache: "no-store" })
        .then((r) => r.json())
        .catch(() => ({})),
      fetch("/api/college-session", { cache: "no-store" })
        .then((r) => r.json())
        .catch(() => ({})),
    ]).then(([status, session]) => {
      if (!alive) return;
      const closed = status && status.open === false;
      const loggedIn = Boolean(session?.college || session?.organiser);
      if (closed || loggedIn) {
        setCover(false);
        return;
      }
      try {
        sessionStorage.setItem("umang-login", "1");
      } catch {
        // Private-mode storage errors must not block the redirect.
      }
      router.replace("/?login=1");
    });
    return () => {
      alive = false;
    };
  }, [router]);

  // Lock body scroll while the cover is up.
  useEffect(() => {
    if (!cover) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [cover]);

  if (!cover) return null;

  return <div className="gate-overlay" aria-hidden="true" />;
}
