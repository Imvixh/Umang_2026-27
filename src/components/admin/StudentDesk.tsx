"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StudentDetail, TeamPrintCard } from "@/lib/admin-data";
import { collegeById } from "@/lib/colleges";
import {
  isEventGameSlug,
  isPairGameSlug,
  suppressesCaptainLabel,
} from "@/data/content";

/** The Umang ID card itself — used for the single-student print and for
 *  every page of the team print, always in the same approved format. */
function IdCardView({
  fullName,
  collegeName,
  rollNumber,
  registrationNumber,
  gameLine,
  teamRegistrationId,
  email,
  mobile,
  enrollmentId,
  verified,
  passportUrl,
  livePhotoUrl,
}: {
  fullName: string;
  collegeName?: string;
  rollNumber: string;
  registrationNumber: string;
  gameLine: string;
  teamRegistrationId?: string | null;
  email: string;
  mobile: string;
  enrollmentId: string;
  verified: boolean;
  passportUrl: string | null;
  livePhotoUrl: string | null;
}) {
  return (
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
            <tr><td>Name</td><td><b>{fullName}</b></td></tr>
            <tr><td>College</td><td>{collegeName}</td></tr>
            <tr><td>Roll No.</td><td>{rollNumber}</td></tr>
            <tr><td>Reg. No.</td><td>{registrationNumber}</td></tr>
            <tr><td>Game</td><td>{gameLine}</td></tr>
            {teamRegistrationId && (
              <tr><td>Team Reg. ID</td><td>{teamRegistrationId}</td></tr>
            )}
            <tr><td>Email</td><td>{email}</td></tr>
            <tr><td>Phone</td><td>{mobile}</td></tr>
            <tr>
              <td>Enrollment ID</td>
              <td><b>{enrollmentId}</b></td>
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
            {passportUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={passportUrl} alt="Passport photo" />
            ) : (
              <span className="ph">Passport Photo</span>
            )}
            Passport Photo (uploaded)
          </div>
          <div className="uid-photo">
            {livePhotoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={livePhotoUrl} alt="Live photo" />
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
  );
}

/** Print-only page header (layout locked by the organiser from the
 *  dummy preview, 2026-12-06): Umang logo left, "Umang 2026–27
 *  Registration / Organised by GEC Bhojpur" centre, college logo right.
 *  Hidden on screen; admin.css shows it only in the print output. */
function PrintHead() {
  return (
    <div className="print-head" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ph-logo" src="/umang-logo.jpg" alt="" />
      <div className="ph-ttl">
        <div className="ph-a">Umang 2026–27 Registration</div>
        <div className="ph-b">Organised by GEC Bhojpur</div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ph-clogo" src="/college-logo.jpg" alt="" />
    </div>
  );
}

/** The participant declaration printed BELOW every ID card — wording
 *  dictated verbatim by the organiser (2026-12-06), stored in
 *  docs/id-card-disclaimer.md. Do not reword. Print-only on screen. */
function DisclaimerBlock() {
  return (
    <div className="uid-disclaimer">
      <ol>
        <li>I confirm that all the information and documents submitted by me for participation are true and authentic.</li>
        <li>I shall maintain discipline, decorum and sportsmanship throughout the event and follow all instructions issued by the organising committee, event coordinators and college authorities.</li>
        <li>I shall respect the host institution, its staff, volunteers, fellow participants and other members present during the event.</li>
        <li>I shall not engage in any form of ragging, misbehaviour, harassment, violence, abusive language, misconduct or any activity that may disturb the peaceful conduct of the event.</li>
        <li>I shall take proper care of the college premises, sports equipment, accommodation facilities (if provided) and other institutional property. I shall be responsible for any damage caused by me.</li>
        <li>I understand that the organising committee and host institution shall not be responsible for any loss of personal belongings, valuables or injuries arising from my negligence or violation of safety instructions.</li>
        <li>I shall strictly follow the rules and regulations of the respective sports/events and accept the decisions of the referees, judges and organising committee as final.</li>
        <li>I shall not consume or possess any prohibited substances, alcohol, tobacco or intoxicating materials within the college premises.</li>
        <li>I shall immediately inform the organising committee about any emergency, health issue or incident requiring assistance.</li>
        <li>I understand that any violation of the above conditions may lead to disciplinary action, disqualification or removal from the event, as deemed appropriate by the organising committee.</li>
        <li>I shall abide by all additional guidelines issued by the UMANG 2026–27 Organising Committee during the event.</li>
      </ol>
      <p className="consent">
        I have carefully read and understood all the above conditions and
        hereby give my consent to abide by them. I accept responsibility for
        my conduct throughout my participation in UMANG 2026–27.
      </p>
      <div className="sign-row">
        <div className="sign-left">
          <div>Date: ___________________</div>
          <div style={{ marginTop: 14 }}>
            Place: Government Engineering College Bhojpur
          </div>
        </div>
        <div className="sign-right">Signature: ___________________</div>
      </div>
      <div className="foot">
        UMANG 2026–27 Organising Committee
        <br />
        Government Engineering College Bhojpur
        <br />
        Patna Division, Bihar
      </div>
    </div>
  );
}

export default function StudentDesk({ detail }: { detail: StudentDetail }) {
  const router = useRouter();
  const college = collegeById(detail.collegeId);
  const [status, setStatus] = useState(detail.status);
  const [livePhoto, setLivePhoto] = useState<string | null>(detail.livePhoto);
  const [capturing, setCapturing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [printTarget, setPrintTarget] = useState<"single" | number>("single");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const verified = status === "verified";
  const gameLine = detail.entries
    .map(
      (e) =>
        e.gameName +
        (e.eventName ? ` — ${e.eventName}` : "") +
        (e.isCaptain && !suppressesCaptainLabel(e.gameSlug) ? " (Captain)" : ""),
    )
    .join(", ");
  const teamLine = detail.entries.find((e) => e.teamRegistrationId);

  useEffect(() => {
    const reset = () => setPrintTarget("single");
    window.addEventListener("afterprint", reset);
    return () => window.removeEventListener("afterprint", reset);
  }, []);

  function doPrint(target: "single" | number) {
    setPrintTarget(target);
    // Let React apply the print-target class before the dialog opens.
    setTimeout(() => window.print(), 80);
  }

  /** Live photo for a team-print card — the captain's card follows this
   *  page's own capture state, members use their saved photo. */
  function cardLivePhoto(card: TeamPrintCard): string | null {
    return card.enrollmentId === detail.enrollmentId
      ? livePhoto
      : card.livePhotoUrl;
  }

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
      // Drop the client router cache so the dashboard / college list /
      // captain's team table refetch with this new status instead of
      // showing the cached copy (local state above already shows it
      // here instantly).
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setMsg(d.error || "Could not mark verified. Please try again.");
    }
  }

  async function startCamera() {
    setMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        // A sensible fixed resolution starts faster and matches the
        // capture size below — the camera no longer negotiates its
        // maximum (often 1080p) just for an ID-card photo.
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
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
    // Cap the capture at 960px on the long side: plenty for the ID
    // card, but the JPEG drops from several hundred KB (full webcam
    // resolution) to roughly 100 KB, so saving over fest Wi-Fi is
    // noticeably quicker.
    const vw = video.videoWidth || 640;
    const vh = video.videoHeight || 480;
    const scale = Math.min(1, 960 / Math.max(vw, vh));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(vw * scale);
    canvas.height = Math.round(vh * scale);
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82),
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
      // Same cache invalidation as Mark as Verified — the captain's
      // team table must show this member's photo as captured when the
      // desk navigates back to it.
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setMsg(d.error || "Live photo could not be saved. Please try again.");
    }
  }

  return (
    <div className={printTarget === "single" ? "pt-single" : "pt-team"}>
      <div className="adm-card">
        <h2>Student Details</h2>
        <div className="adm-detail-grid">
          <div><b>Full Name</b>{detail.fullName}</div>
          <div><b>Enrollment ID</b>{detail.enrollmentId}</div>
          <div><b>College</b>{college?.name}</div>
          <div><b>Game / Event</b>{gameLine || "—"}</div>
          {teamLine?.teamRegistrationId && (
            <div>
              <b>
                {suppressesCaptainLabel(teamLine.gameSlug)
                  ? "Registration ID"
                  : "Team Registration ID"}
              </b>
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

      {detail.captainTeams.map((team, ti) => {
        const missingLive = team.printCards.filter((c) => !cardLivePhoto(c));
        // Event games (Athletics + Culture & Arts): the group is an
        // event entry, not a team — Participant 1 is the primary
        // record, never labelled Captain. Pair games (Chess + Table
        // Tennis) get the same treatment: a player entry whose
        // primary record is Player 1, never a captain.
        const isEventTeam = isEventGameSlug(team.gameSlug);
        const isPairTeam = isPairGameSlug(team.gameSlug);
        const isGroupEntry = isEventTeam || isPairTeam;
        return (
          <div className="adm-card" key={ti}>
            <h2>
              {isGroupEntry ? "Participants" : "Team"} — {team.gameName}
              {team.eventName ? ` (${team.eventName})` : ""}
            </h2>
            <p style={{ margin: "0 0 12px", color: "#555", fontSize: ".92rem" }}>
              {team.teamName ? `${team.teamName} · ` : ""}
              {team.teamRegistrationId
                ? `${isGroupEntry ? "Registration ID" : "Team Registration ID"}: ${team.teamRegistrationId} · `
                : ""}
              {team.members.length} student{team.members.length === 1 ? "" : "s"}{" "}
              {isEventTeam
                ? "registered together for this event. Open each participant to check documents, mark verified and capture the live photo one by one — then print all their ID cards here in one go."
                : isPairTeam
                  ? "registered together in this entry. Open each player to check documents, mark verified and capture the live photo one by one — then print all their ID cards here in one go."
                  : "in this team. Open each member to check documents, mark verified and capture the live photo one by one — then print the whole team's ID cards here in one go."}
            </p>
            <div style={{ overflowX: "auto" }}>
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Enrollment ID</th>
                    <th>Status</th>
                    <th>Live Photo</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {team.members.map((m) => {
                    const mStatus = m.isCaptain ? status : m.status;
                    const mLive = m.isCaptain
                      ? Boolean(livePhoto)
                      : m.hasLivePhoto;
                    return (
                      <tr key={m.enrollmentId}>
                        <td>
                          {m.fullName}
                          {m.isCaptain && !isGroupEntry ? " (Captain)" : ""}
                        </td>
                        <td>{m.enrollmentId}</td>
                        <td>{mStatus === "verified" ? "Verified" : "Pending"}</td>
                        <td>{mLive ? "Captured" : "Not captured"}</td>
                        <td>
                          {m.isCaptain ? (
                            "This page"
                          ) : (
                            <Link href={`/admin/student/${m.enrollmentId}`}>
                              Open / Verify
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="adm-actions">
              <button
                className="adm-btn"
                disabled={missingLive.length > 0}
                title={
                  missingLive.length === 0
                    ? isGroupEntry
                      ? "Print every player's ID card in one print job"
                      : "Print every team member's ID card in one print job"
                    : isGroupEntry
                      ? "Capture the live photo of every player first"
                      : "Capture the live photo of every team member first"
                }
                onClick={() => doPrint(ti)}
              >
                {isGroupEntry ? "Print ID Cards" : "Print Team ID Cards"}
              </button>
              {missingLive.length > 0 && (
                <span style={{ alignSelf: "center", color: "#b91c1c", fontSize: ".9rem" }}>
                  {isGroupEntry ? "Print" : "Team print"} is blocked — live photo missing for:{" "}
                  {missingLive.map((c) => c.fullName).join(", ")}.
                </span>
              )}
            </div>
          </div>
        );
      })}

      <div className="adm-card">
        <h2>Umang ID Card</h2>
        <div id="print-area">
          <PrintHead />
          <IdCardView
            fullName={detail.fullName}
            collegeName={college?.name}
            rollNumber={detail.rollNumber}
            registrationNumber={detail.registrationNumber}
            gameLine={gameLine}
            teamRegistrationId={teamLine?.teamRegistrationId}
            email={detail.email}
            mobile={detail.mobile}
            enrollmentId={detail.enrollmentId}
            verified={verified}
            passportUrl={detail.docs.passport}
            livePhotoUrl={livePhoto}
          />
          <DisclaimerBlock />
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
            onClick={() => doPrint("single")}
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

      {/* Team print: one page per student (captain + every member), each
          page = ID card on top + the declaration below. Screen-hidden;
          only used when "Print Team ID Cards" is clicked. */}
      <div id="team-print-area">
        {(typeof printTarget === "number"
          ? (detail.captainTeams[printTarget]?.printCards ?? [])
          : []
        ).map((card) => (
            <div
              className="team-print-page"
              key={`${card.enrollmentId}-${card.gameLine}`}
            >
              <PrintHead />
              <IdCardView
                fullName={card.fullName}
                collegeName={collegeById(card.collegeId)?.name}
                rollNumber={card.rollNumber}
                registrationNumber={card.registrationNumber}
                gameLine={card.gameLine}
                teamRegistrationId={card.teamRegistrationId}
                email={card.email}
                mobile={card.mobile}
                enrollmentId={card.enrollmentId}
                verified={
                  card.enrollmentId === detail.enrollmentId
                    ? verified
                    : card.status === "verified"
                }
                passportUrl={card.passportUrl}
                livePhotoUrl={cardLivePhoto(card)}
              />
              <DisclaimerBlock />
            </div>
        ))}
      </div>
    </div>
  );
}
