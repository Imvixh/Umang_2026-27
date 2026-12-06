"use client";

import { useEffect } from "react";
import CollegeLoginCard, { type GateSessionInfo } from "./CollegeLoginCard";

/**
 * The college login popup on the HOMEPAGE (user's final flow,
 * 2026-12-06): a logged-out visitor who taps a game card never
 * leaves the homepage — the page stays in place behind a blurred,
 * darkened full-viewport overlay and this small modal card appears
 * in the exact centre with ONLY the Username-or-Email field, the
 * Password field, a "Remember me" tick and a "Sign In" button (the
 * `minimal` CollegeLoginCard). On successful sign-in the popup
 * simply disappears and the visitor stays on the homepage; from
 * then on every game card opens its game page directly.
 *
 * The card itself carries nothing extra, exactly as specified; the
 * popup can be dismissed without logging in (backdrop click or
 * Esc) because the public homepage must stay browsable — the gate
 * only guards entering a game page / registering.
 */
export default function HomeGateModal({
  open,
  onClose,
  onLogin,
}: {
  open: boolean;
  onClose: () => void;
  onLogin: (session: GateSessionInfo) => void;
}) {
  // Lock body scroll while the popup is up — the blurred homepage
  // behind must not scroll under the modal. Esc dismisses.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="gate-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="College login required"
      onClick={(e) => {
        // Backdrop click (not a click inside the card) dismisses.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gate-modal">
        <CollegeLoginCard minimal gameName="Umang 2026–27" onLogin={onLogin} />
      </div>
    </div>
  );
}
