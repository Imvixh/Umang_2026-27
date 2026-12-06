"use client";

import { useRef, useState } from "react";
import Link from "next/link";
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

interface IndexEntry {
  e: string;
  n: string;
  c: string;
}

/** The student index is fetched once per browser session and kept in
 *  module memory (shared by every SearchBox on every admin page), so
 *  suggestions filter locally on the desk machine — no request per
 *  keystroke. Submitting the form keeps the exact old behaviour: it
 *  navigates straight to the typed Enrollment ID's page. */
let searchIndex: IndexEntry[] | null = null;
let searchIndexPromise: Promise<IndexEntry[]> | null = null;

function loadSearchIndex(): Promise<IndexEntry[]> {
  if (searchIndex) return Promise.resolve(searchIndex);
  if (!searchIndexPromise) {
    searchIndexPromise = fetch("/api/admin/index")
      .then((r) => (r.ok ? r.json() : { students: [] }))
      .then((d: { students?: IndexEntry[] }) => {
        searchIndex = d.students ?? [];
        return searchIndex;
      })
      .catch(() => {
        searchIndexPromise = null;
        return [] as IndexEntry[];
      });
  }
  return searchIndexPromise;
}

export function SearchBox({ autoFocus = false }: { autoFocus?: boolean }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<IndexEntry[]>([]);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function updateMatches(v: string) {
    setQuery(v);
    const q = v.trim().toUpperCase();
    if (q.length < 2) {
      setMatches([]);
      setOpen(false);
      return;
    }
    const idx = await loadSearchIndex();
    const found = idx
      .filter(
        (s) =>
          s.e.toUpperCase().includes(q) || s.n.toUpperCase().includes(q),
      )
      .slice(0, 8);
    setMatches(found);
    setOpen(found.length > 0);
  }

  function go(eid: string) {
    setOpen(false);
    router.push(`/admin/student/${encodeURIComponent(eid.toUpperCase())}`);
  }

  return (
    <form
      className="adm-search"
      onSubmit={(e) => {
        e.preventDefault();
        if (query.trim()) {
          setOpen(false);
          router.push(
            `/admin/student/${encodeURIComponent(query.trim().toUpperCase())}`,
          );
        }
      }}
    >
      <input
        ref={inputRef}
        name="eid"
        placeholder="Search by Enrollment ID — e.g. BUX-10001"
        autoFocus={autoFocus}
        aria-label="Enrollment ID"
        autoComplete="off"
        value={query}
        onChange={(e) => updateMatches(e.target.value)}
        onFocus={() => {
          // Warm the index as soon as the desk clicks into the box, so
          // the first keystrokes already filter locally.
          void loadSearchIndex();
          if (matches.length > 0) setOpen(true);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
      />
      <button className="adm-btn" type="submit">
        Search Student
      </button>
      {open && (
        <div className="adm-suggest" role="listbox" aria-label="Matching students">
          {matches.map((m) => (
            <Link
              key={m.e}
              href={`/admin/student/${encodeURIComponent(m.e)}`}
              onMouseDown={(e) => {
                e.preventDefault();
                go(m.e);
              }}
            >
              <span>
                <b>{m.e}</b> · {m.n}
              </span>
              <span className="adm-suggest-college">{m.c}</span>
            </Link>
          ))}
        </div>
      )}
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
