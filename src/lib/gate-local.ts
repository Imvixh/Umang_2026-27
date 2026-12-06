/**
 * Local, client-only signal that a college-gate login exists in
 * this browser — used ONLY to decide the game-page guard's first
 * paint (see GamePageGuard). It is never trusted for access: the
 * guard still revalidates against /api/college-session in the
 * background, and /api/register keeps deriving the college from
 * the real server session, so a forged or stale signal gains
 * nothing beyond seeing a public game page a moment earlier.
 *
 * Two signals, either is enough:
 *  1. The Supabase auth cookie (sb-…-auth-token) is present in
 *     document.cookie. The gate's cookies are not httpOnly, and
 *     their lifetime already mirrors "Remember me": persistent
 *     when the tick is on, browser-session-only when it is off.
 *  2. An explicit flag written by the login card on a successful
 *     sign-in — localStorage when "Remember me" is on,
 *     sessionStorage when it is off — and cleared on logout.
 */
const FLAG_KEY = "umang-gate";

/** Synchronous, no network: does this browser look gate-logged-in? */
export function hasLocalGateSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (/(?:^|;\s*)sb-[^=;]*-auth-token(?:\.\d+)?=/.test(document.cookie)) {
      return true;
    }
  } catch {
    // Cookie access can throw in exotic privacy modes — fall through.
  }
  try {
    if (localStorage.getItem(FLAG_KEY) === "1") return true;
    if (sessionStorage.getItem(FLAG_KEY) === "1") return true;
  } catch {
    // Storage may be unavailable (private mode) — treat as logged out.
  }
  return false;
}

/** Called by the login card right after a successful sign-in. */
export function markGateLoggedIn(remember: boolean): void {
  try {
    if (remember) {
      localStorage.setItem(FLAG_KEY, "1");
      sessionStorage.removeItem(FLAG_KEY);
    } else {
      sessionStorage.setItem(FLAG_KEY, "1");
      localStorage.removeItem(FLAG_KEY);
    }
  } catch {
    // The cookie signal still covers the common case.
  }
}

/** Called on logout so the gate closes again immediately. */
export function clearGateLocal(): void {
  try {
    localStorage.removeItem(FLAG_KEY);
  } catch {
    // Nothing to clear if storage is unavailable.
  }
  try {
    sessionStorage.removeItem(FLAG_KEY);
  } catch {
    // Same as above.
  }
}
