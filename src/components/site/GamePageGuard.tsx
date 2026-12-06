"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clearGateLocal, hasLocalGateSession } from "@/lib/gate-local";

// Layout effects fire before the browser paints the hydrated page;
// on the server they do not run at all, so fall back to useEffect
// there to avoid React's SSR warning.
const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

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
 *
 * Smoothness fix (2026-12-06, user's live-test report): the check
 * used to be two no-store network fetches — /api/college-session
 * runs Supabase auth.getUser(), a network validation — so even a
 * logged-in visitor stared at the blur on EVERY game navigation
 * until both round trips finished. Now the first paint is decided
 * locally and synchronously (hasLocalGateSession: the Supabase
 * auth cookie / the login flag — no network): with a local signal
 * the cover lifts immediately, before first paint, and the same
 * two fetches only revalidate in the background — if they say
 * "logged out" after all (stale or forged local signal) the cover
 * goes back up and the redirect runs exactly as before. With no
 * local signal nothing changes: the cover waits for the server
 * answer. This is a first-paint optimisation only — /api/register
 * still requires the real server session, unchanged.
 */
export default function GamePageGuard() {
  const router = useRouter();
  const [cover, setCover] = useState(true);

  useIsoLayoutEffect(() => {
    let alive = true;
    // Optimistic local check: synchronous, before paint, no fetch.
    const optimistic = hasLocalGateSession();
    if (optimistic) setCover(false);

    let fetchFailed = false;
    const load = (url: string) =>
      fetch(url, { cache: "no-store" })
        .then((r) => r.json())
        .catch(() => {
          fetchFailed = true;
          return {};
        });
    Promise.all([
      load("/api/registration-status"),
      load("/api/college-session"),
    ]).then(([status, session]) => {
      if (!alive) return;
      const closed = status && status.open === false;
      const loggedIn = Boolean(session?.college || session?.organiser);
      if (closed || loggedIn) {
        setCover(false);
        return;
      }
      // The server says there is no gate session. If the fetches
      // themselves failed (network hiccup) and the page was opened
      // optimistically, leave it open — the register API still
      // enforces the real session, and the next navigation
      // re-checks. A visitor with no local signal keeps the old
      // behaviour either way.
      if (fetchFailed && optimistic) return;
      if (optimistic) {
        // Stale or forged local signal — forget it and re-cover
        // before bouncing, so the page never sits usable.
        clearGateLocal();
        setCover(true);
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
