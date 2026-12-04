"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/**
 * TOTP (Google Authenticator) enrollment + status, shown on the dashboard.
 * If the admin has no verified factor yet, they can enrol here: scan the QR
 * with Google Authenticator, then confirm with a 6-digit code. Once a
 * verified factor exists, the login flow requires the code (aal2).
 */
export default function MfaSetup() {
  const [state, setState] = useState<"loading" | "none" | "enrolling" | "done">(
    "loading",
  );
  const [qr, setQr] = useState("");
  const [secret, setSecret] = useState("");
  const [factorId, setFactorId] = useState("");
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      if (!supabase) return;
      const { data } = await supabase.auth.mfa.listFactors();
      const verified = data?.totp?.some((f) => f.status === "verified");
      setState(verified ? "done" : "none");
      // Clean up any half-finished unverified factors from earlier attempts
      for (const f of data?.totp ?? []) {
        if (f.status !== "verified") {
          await supabase.auth.mfa.unenroll({ factorId: f.id });
        }
      }
    })();
  }, []);

  async function startEnroll() {
    const supabase = createClient();
    if (!supabase) return;
    setMsg("");
    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: "Umang Admin",
    });
    if (error || !data) {
      setMsg("Could not start enrollment. Please try again.");
      return;
    }
    setQr(data.totp.qr_code);
    setSecret(data.totp.secret);
    setFactorId(data.id);
    setState("enrolling");
  }

  async function confirm() {
    const supabase = createClient();
    if (!supabase || !factorId) return;
    setMsg("");
    const { data: challenge, error: chErr } =
      await supabase.auth.mfa.challenge({ factorId });
    if (chErr || !challenge) {
      setMsg("Could not start the check. Try again.");
      return;
    }
    const { error } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: code.trim(),
    });
    if (error) {
      setMsg("That code did not match — check the code in Google Authenticator and try again.");
      return;
    }
    setState("done");
    setMsg("Google Authenticator is now linked. From the next login, the 6-digit code will be asked after your password.");
  }

  if (state === "loading") return null;
  if (state === "done") {
    return (
      <div className="adm-card">
        <h2>Two-Step Verification (Google Authenticator)</h2>
        <p style={{ margin: 0, color: "#555" }}>
          Status: <b style={{ color: "#15803d" }}>ON</b> — a 6-digit
          authenticator code is required at login.
        </p>
        {msg && <p style={{ marginTop: 10 }}>{msg}</p>}
      </div>
    );
  }
  return (
    <div className="adm-card">
      <h2>Two-Step Verification (Google Authenticator)</h2>
      <p style={{ color: "#555", marginTop: 0 }}>
        Status: <b>NOT set up yet</b>. Set it up once — after that, login
        will ask for the 6-digit code from Google Authenticator along with
        your password.
      </p>
      {state === "none" && (
        <button className="adm-btn" onClick={startEnroll}>
          Set Up Google Authenticator
        </button>
      )}
      {state === "enrolling" && (
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qr}
            alt="QR code for Google Authenticator"
            style={{ width: 180, height: 180, background: "#fff" }}
          />
          <p style={{ fontSize: ".9rem", color: "#555" }}>
            Scan this QR code in Google Authenticator (or type the key
            manually: <code>{secret}</code>), then enter the 6-digit code
            shown in the app.
          </p>
          <div className="adm-search">
            <input
              style={{ textTransform: "none" }}
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
            <button className="adm-btn" onClick={confirm}>
              Confirm &amp; Turn On
            </button>
          </div>
        </div>
      )}
      {msg && <div className="adm-error">{msg}</div>}
    </div>
  );
}
