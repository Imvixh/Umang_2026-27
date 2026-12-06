"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      className="adm-btn line"
      onClick={async () => {
        const supabase = createClient();
        await supabase?.auth.signOut();
        router.push("/admin/login");
        router.refresh();
      }}
    >
      Sign Out
    </button>
  );
}

export function SearchBox({ autoFocus = false }: { autoFocus?: boolean }) {
  const router = useRouter();
  return (
    <form
      className="adm-search"
      onSubmit={(e) => {
        e.preventDefault();
        const v = new FormData(e.currentTarget).get("eid");
        if (typeof v === "string" && v.trim()) {
          router.push(`/admin/student/${encodeURIComponent(v.trim().toUpperCase())}`);
        }
      }}
    >
      <input
        name="eid"
        placeholder="Search by Enrollment ID — e.g. BUX-10001"
        autoFocus={autoFocus}
        aria-label="Enrollment ID"
      />
      <button className="adm-btn" type="submit">
        Search Student
      </button>
    </form>
  );
}

/**
 * Registration Open / Close switch for the dashboard. `initialOpen` is
 * the state read on the server; null means the settings row could not be
 * read (migration 20261206000008 not run yet) — registration then stays
 * open (fail-open) and the card says the switch is not set up.
 */
export function RegistrationToggle({
  initialOpen,
}: {
  initialOpen: boolean | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState<boolean | null>(initialOpen);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function flip() {
    if (open === null) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/admin/registration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ open: !open }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        open?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setMsg(data.error || "Could not change the setting. Please try again.");
      } else {
        setOpen(data.open ?? !open);
        router.refresh();
      }
    } catch {
      setMsg("Could not change the setting. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="adm-card reg-toggle">
      <div>
        <h2>Registration {open === null ? "" : open ? "— OPEN" : "— CLOSED"}</h2>
        <p className="reg-toggle-sub">
          {open === null
            ? "The switch is not set up yet — registration is open. Run migration 20261206000008 in the Supabase SQL Editor to enable this switch."
            : open
              ? "Students can register from every game page right now."
              : "Registration is closed — every game page shows “Registration Closed” and no new registration is accepted."}
        </p>
        {msg && <p className="reg-toggle-msg">{msg}</p>}
      </div>
      {open !== null && (
        <button
          className={`adm-btn${open ? "" : " green"}`}
          onClick={flip}
          disabled={busy}
        >
          {busy ? "Saving…" : open ? "Close Registration" : "Open Registration"}
        </button>
      )}
    </div>
  );
}
