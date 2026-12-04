"use client";

export default function PrintButton() {
  return (
    <button className="adm-btn" onClick={() => window.print()}>
      Print / Save as PDF
    </button>
  );
}
