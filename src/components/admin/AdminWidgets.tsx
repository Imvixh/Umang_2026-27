"use client";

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
