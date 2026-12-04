"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm({
  configured,
  missingKeys,
}: {
  configured: boolean;
  missingKeys: string[];
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const supabase = createClient();
    if (!supabase) {
      setError("Supabase is not configured yet.");
      return;
    }
    setBusy(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (signInError) {
      setBusy(false);
      setError("Login failed — please check the email and password.");
      return;
    }
    const { data: aal } =
      await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.nextLevel === "aal2" && aal.currentLevel === "aal1") {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const totp = factors?.totp?.find((f) => f.status === "verified");
      if (totp) {
        setFactorId(totp.id);
        setBusy(false);
        return; // show the authenticator-code step
      }
    }
    setBusy(false);
    router.push("/admin");
    router.refresh();
  }

  async function onCodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const supabase = createClient();
    if (!supabase || !factorId) return;
    setBusy(true);
    const { data: challenge, error: chErr } =
      await supabase.auth.mfa.challenge({ factorId });
    if (chErr || !challenge) {
      setBusy(false);
      setError("Could not start the authenticator check. Try again.");
      return;
    }
    const { error: verErr } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: code.trim(),
    });
    setBusy(false);
    if (verErr) {
      setError("That code did not match. Please try the current code from Google Authenticator.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  if (!configured) {
    return (
      <div className="adm-login">
        <h1>Umang Admin</h1>
        <p>Verification desk — GEC Bhojpur</p>
        <div className="adm-error">
          The admin panel is not configured yet. These keys are missing in
          .env.local: {missingKeys.join(", ")}. Fill them and restart the
          site.
        </div>
      </div>
    );
  }

  return (
    <div className="adm-login">
      <h1>Umang Admin</h1>
      <p>Verification desk — GEC Bhojpur. Authorised access only.</p>

      {!factorId ? (
        <form onSubmit={onPasswordSubmit}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button className="adm-btn" type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign In"}
          </button>
        </form>
      ) : (
        <form onSubmit={onCodeSubmit}>
          <label htmlFor="code">Google Authenticator Code</label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
          <button className="adm-btn" type="submit" disabled={busy}>
            {busy ? "Verifying…" : "Verify Code"}
          </button>
        </form>
      )}
      {error && (
        <div className="adm-error" style={{ marginTop: 16 }}>
          {error}
        </div>
      )}
    </div>
  );
}
