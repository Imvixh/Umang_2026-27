"use client";

import { useState } from "react";

export function GameHeroCtas() {
  const scrollTo = (id: string) => {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  return (
    <div className="gp-cta-row">
      <button
        type="button"
        className="btn btn-red"
        onClick={() => scrollTo("gp-register")}
      >
        Click to Register
      </button>
      <button
        type="button"
        className="btn btn-ghost"
        onClick={() => scrollTo("gp-rules")}
      >
        Rule Book
      </button>
    </div>
  );
}

export function RuleBookButtons({
  gameName,
  pdf,
  openLabel = "Open Rule Book",
}: {
  gameName: string;
  pdf?: string;
  openLabel?: string;
}) {
  const [showNote, setShowNote] = useState(false);
  if (pdf) {
    return (
      <div className="gp-cta-row" style={{ marginTop: 0 }}>
        <a
          className="btn btn-red btn-sm"
          href={pdf}
          target="_blank"
          rel="noopener noreferrer"
        >
          {openLabel}
        </a>
        <a className="btn btn-line btn-sm" href={pdf} download>
          Download PDF
        </a>
      </div>
    );
  }
  return (
    <>
      <div className="gp-cta-row" style={{ marginTop: 0 }}>
        <button
          type="button"
          className="btn btn-red btn-sm"
          onClick={() => setShowNote(true)}
        >
          Open Rule Book
        </button>
        <button
          type="button"
          className="btn btn-line btn-sm"
          onClick={() => setShowNote(true)}
        >
          Download PDF
        </button>
      </div>
      {showNote && (
        <p className="games-note" style={{ marginTop: 12 }}>
          The {gameName} rule book PDF will be placed here by the organising
          committee — this button will open / download that same PDF.
        </p>
      )}
    </>
  );
}
