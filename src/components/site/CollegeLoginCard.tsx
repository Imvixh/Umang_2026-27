"use client";

import { useState } from "react";
import { markGateLoggedIn } from "@/lib/gate-local";

export interface CollegeSessionInfo {
  id: number;
  name: string;
  short: string;
}

/**
 * What a successful gate login (or the /api/college-session check)
 * reports: either a college session — forms locked to that college —
 * or the organiser's master session (UMANGADMIN), where the forms
 * open with a college picker and submissions are accepted for
 * whichever college is picked.
 */
export type GateSessionInfo =
  | { type: "college"; college: CollegeSessionInfo }
  | { type: "organiser"; username: string };

/**
 * The registration gate (user's design, 2026-12-06): shown in place
 * of the registration form until the visitor logs in with one of the
 * 6 college accounts. The username + password are the ones the
 * organising team gave to that college.
 */
export default function CollegeLoginCard({
  gameName,
  onLogin,
  minimal = false,
}: {
  gameName: string;
  onLogin: (session: GateSessionInfo) => void;
  /**
   * Minimal variant for the full-page gate overlay modal (user's
   * final spec, 2026-12-06): ONLY the Username-or-Email field, the
   * Password field, a "Remember me" tick (default ON — with it on
   * the login persists so the user is not asked again and again;
   * with it off the session cookies carry no Max-Age and the login
   * ends when the browser closes) and a "Sign In" button. No
   * heading, no intro text, no forgot-password, no sign-up. The
   * inline fallback card in the form section keeps the full
   * heading + explanation and its persistent login.
   */
  minimal?: boolean;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/college-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password,
          // Only the popup offers the tick; the inline card always
          // keeps the persistent login it has today.
          remember: minimal ? remember : true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Login failed. Please try again.");
        return;
      }
      // Remember the login locally (same remember semantics as the
      // cookies) so the game-page guard can open instantly on the
      // next navigation instead of waiting on a network check.
      markGateLoggedIn(minimal ? remember : true);
      if (data.organiser) {
        onLogin({ type: "organiser", username: data.username || "UMANGADMIN" });
        return;
      }
      onLogin({
        type: "college",
        college: {
          id: data.collegeId,
          name: data.collegeName,
          short: data.collegeShort || data.collegeName,
        },
      });
    } catch {
      setError("Network problem — please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="reg-form college-login">
      {!minimal && (
        <>
          <h3>College Login — {gameName}</h3>
          <p className="sub">
            Registration for Umang 2026–27 is open only through your college.
            Please log in with the username and password given to your college
            by the organising team — the form will then open with your college
            already selected.
          </p>
        </>
      )}
      <form onSubmit={onSubmit}>
        <div className="f-grid">
          <div className="f-field">
            <label>Username or Email *</label>
            <input
              type="text"
              value={username}
              autoComplete="username"
              placeholder="College username"
              required
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <div className="f-field">
            <label>Password *</label>
            <input
              type="password"
              value={password}
              autoComplete="current-password"
              placeholder="Password"
              required
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        </div>
        {minimal && (
          <label className="gate-remember">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            <span>Remember me</span>
          </label>
        )}
        <div className="gp-cta-row">
          <button type="submit" className="btn btn-red" disabled={busy}>
            {busy
              ? minimal
                ? "Signing in…"
                : "Logging in…"
              : minimal
                ? "Sign In"
                : "Login to Register"}
          </button>
        </div>
        {error && (
          <div className="reg-error" role="alert">
            {error}
          </div>
        )}
      </form>
    </div>
  );
}
