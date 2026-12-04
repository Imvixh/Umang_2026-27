"use client";

import { useRef, useState } from "react";
import type { StudentDetail } from "@/lib/admin-data";
import { collegeById } from "@/lib/colleges";

export default function StudentDesk({ detail }: { detail: StudentDetail }) {
  const college = collegeById(detail.collegeId);
  const [status, setStatus] = useState(detail.status);
  const [livePhoto, setLivePhoto] = useState<string | null>(detail.livePhoto);
  const [capturing, setCapturing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const verified = status === "verified";
  const gameLine = detail.entries
    .map(
      (e) =>
        e.gameName +
        (e.eventName ? ` — ${e.eventName}` : "") +
        (e.isCaptain ? " (Captain)" : ""),
    )
    .join(", ");
  const teamLine = detail.entries.find((e) => e.teamRegistrationId);

  async function markVerified() {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enrollmentId: detail.enrollmentId }),
    });
    setBusy(false);
    if (res.ok) {
      setStatus("verified");
      setMsg("Student marked as Verified.");
    } else {
      const d = await res.json().catch(() => ({}));
      setMsg(d.error || "Could not mark verified. Please try again.");
    }
  }

  async function startCamera() {
    setMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setCapturing(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setMsg("Camera could not be opened. Please allow camera access in the browser and try again.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCapturing(false);
  }

  async function capture() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    stopCamera();
    if (!blob) {
      setMsg("Photo capture failed. Please try again.");
      return;
    }
    setBusy(true);
    const fd = new FormData();
    fd.append("enrollmentId", detail.enrollmentId);
    fd.append("photo", blob, "live.jpg");
    const res = await fetch("/api/admin/live-photo", {
      method: "POST",
      body: fd,
    });
    setBusy(false);
    if (res.ok) {
      const d = await res.json();
      setLivePhoto(d.url || URL.createObjectURL(blob));
      setMsg("Live photo captured and attached to the ID card.");
    } else {
      const d = await res.json().catch(() => ({}));
      setMsg(d.error || "Live photo could not be saved. Please try again.");
    }
  }

  return (
    <>
      <div className="adm-card">
        <h2>Student Details</h2>
        <div className="adm-detail-grid">
          <div><b>Full Name</b>{detail.fullName}</div>
          <div><b>Enrollment ID</b>{detail.enrollmentId}</div>
          <div><b>College</b>{college?.name}</div>
          <div><b>Game / Event</b>{gameLine || "—"}</div>
          {teamLine?.teamRegistrationId && (
            <div>
              <b>Team Registration ID</b>
              {teamLine.teamRegistrationId}
              {teamLine.teamName ? ` · ${teamLine.teamName}` : ""}
            </div>
          )}
          <div><b>Roll Number</b>{detail.rollNumber}</div>
          <div><b>Registration Number</b>{detail.registrationNumber}</div>
          <div><b>Email ID</b>{detail.email}</div>
          <div><b>Phone Number</b>{detail.mobile}</div>
          <div>
            <b>Status</b>
            {verified ? "Verified" : "Pending"}
            {detail.verifiedAt
              ? ` · ${new Date(detail.verifiedAt).toLocaleString("en-IN")}`
              : ""}
          </div>
        </div>
      </div>

      <div className="adm-card">
        <h2>Submitted Documents — check each one</h2>
        <div className="adm-docs">
          {(
            [
              ["Passport-size Photo", detail.docs.passport],
              ["College ID Card Photo", detail.docs.idCard],
              ["Registration Slip Photo", detail.docs.slip],
            ] as const
          ).map(([label, url]) => (
            <div className="adm-doc" key={label}>
              {url ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt={label} />
                  <div className="l">{label}</div>
                  <a href={url} target="_blank" rel="noreferrer">
                    Open large
                  </a>
                </>
              ) : (
                <>
                  <div className="l">{label}</div>
                  <div style={{ color: "#888" }}>Not available</div>
                </>
              )}
            </div>
          ))}
        </div>

        <div className="adm-actions">
          <button
            className={`adm-btn${verified ? " green" : ""}`}
            onClick={markVerified}
            disabled={busy || verified}
          >
            {verified ? "✓ Verified" : "Mark as Verified"}
          </button>
          <span style={{ alignSelf: "center", color: "#555", fontSize: ".9rem" }}>
            Verify only after checking all three documents above. The ID card
            below is a separate step.
          </span>
        </div>
        {msg && <p style={{ marginTop: 12 }}>{msg}</p>}
      </div>

      <div className="adm-card">
        <h2>Umang ID Card</h2>
        <div id="print-area">
          <div className="uid-card">
            <div className="uid-head">
              <span className="t">
                Umang 2026–27 <span>ID Card</span>
                <span className="org">Organised by GEC Bhojpur</span>
              </span>
              <span>2026–27</span>
            </div>
            <div className="uid-body">
              <table>
                <tbody>
                  <tr><td>Name</td><td><b>{detail.fullName}</b></td></tr>
                  <tr><td>College</td><td>{college?.name}</td></tr>
                  <tr><td>Roll No.</td><td>{detail.rollNumber}</td></tr>
                  <tr><td>Reg. No.</td><td>{detail.registrationNumber}</td></tr>
                  <tr><td>Game</td><td>{gameLine}</td></tr>
                  {teamLine?.teamRegistrationId && (
                    <tr><td>Team Reg. ID</td><td>{teamLine.teamRegistrationId}</td></tr>
                  )}
                  <tr><td>Email</td><td>{detail.email}</td></tr>
                  <tr><td>Phone</td><td>{detail.mobile}</td></tr>
                  <tr>
                    <td>Enrollment ID</td>
                    <td><b>{detail.enrollmentId}</b></td>
                  </tr>
                  <tr>
                    <td>Status</td>
                    <td>
                      <span className={`uid-status${verified ? " verified" : ""}`}>
                        {verified ? "VERIFIED" : "PENDING"}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="uid-photos">
                <div className="uid-photo">
                  {detail.docs.passport ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={detail.docs.passport} alt="Passport photo" />
                  ) : (
                    <span className="ph">Passport Photo</span>
                  )}
                  Passport Photo (uploaded)
                </div>
                <div className="uid-photo">
                  {livePhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={livePhoto} alt="Live photo" />
                  ) : (
                    <span className="ph">Live Photo — capture at the desk</span>
                  )}
                  Live Photo (at the desk)
                </div>
              </div>
            </div>
            <div className="uid-foot">
              <span>GEC Bhojpur · Inter-College Sports Fest</span>
              <span>14 · 15 · 16 December</span>
            </div>
          </div>
        </div>

        <div className="adm-actions">
          {!capturing ? (
            <button className="adm-btn" onClick={startCamera} disabled={busy}>
              {livePhoto ? "Retake Live Photo" : "Capture Live Photo"}
            </button>
          ) : (
            <>
              <button className="adm-btn" onClick={capture} disabled={busy}>
                Capture
              </button>
              <button className="adm-btn line" onClick={stopCamera}>
                Cancel
              </button>
            </>
          )}
          <button
            className="adm-btn line"
            disabled={!livePhoto}
            title={
              livePhoto
                ? "Print the ID card"
                : "Capture the live photo first — print stays blocked until then"
            }
            onClick={() => window.print()}
          >
            Print ID Card
          </button>
          {!livePhoto && (
            <span style={{ alignSelf: "center", color: "#b91c1c", fontSize: ".9rem" }}>
              Print is blocked until the live photo is captured.
            </span>
          )}
        </div>
        {capturing && (
          <div style={{ marginTop: 14 }}>
            <video ref={videoRef} className="adm-video" playsInline muted />
          </div>
        )}
      </div>
    </>
  );
}
