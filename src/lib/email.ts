// Registration confirmation emails via SMTP (Gmail App Password).
// Sender: the developer-profile Gmail (ervishalkumar.dev@gmail.com).
// SMTP_USER / SMTP_PASS live ONLY in .env.local + Vercel env — never in code.
// If SMTP is not configured, sending is skipped silently: a mail failure
// must NEVER fail a registration (the Enrollment ID is also shown on the
// success screen and stored in the database / admin panel).

import nodemailer from "nodemailer";

const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = Number(process.env.SMTP_PORT || "465");
const SMTP_USER = (process.env.SMTP_USER || "").trim();
// Google shows the App Password in 4 groups with spaces for readability;
// the real password has NO spaces, so strip them — with or without spaces
// in .env.local / Vercel env, login works the same.
const SMTP_PASS = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
const FROM_NAME = "Umang 2026-27 — GEC Bhojpur";
// Public origin used for the logo images in the mail footer (mail clients
// can only load hosted images). Override with NEXT_PUBLIC_SITE_URL if the
// site's address ever changes.
const SITE_ORIGIN = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://gec-bhojpur-umang26-27.vercel.app"
).replace(/\/$/, "");

export const emailConfigured = () => Boolean(SMTP_USER && SMTP_PASS);

function transporter() {
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

export interface MailPerson {
  name: string;
  email: string;
  enrollmentId: string;
}

function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function mailHtml(opts: {
  person: MailPerson;
  gameName: string;
  collegeName: string;
  eventName?: string;
  registrationId?: string;
  teamList?: MailPerson[];
  isCaptain: boolean;
  // Event-first games (Athletics + Culture & Arts) have no captain:
  // the primary registrant is "Participant 1", so the group list is
  // labelled "Participants" and the ID line drops the word "Team".
  isEventEntry?: boolean;
}) {
  const { person, gameName, collegeName, eventName, registrationId, teamList, isCaptain, isEventEntry } = opts;
  const teamRows =
    isCaptain && teamList && teamList.length > 1
      ? `<p style="margin:18px 0 6px;font-weight:bold;color:#0a1730;">${isEventEntry ? "Participants" : "Your Team"} (Registration ID: ${esc(registrationId || "")})</p>
         <table cellpadding="6" cellspacing="0" style="border-collapse:collapse;font-size:14px;">
           ${teamList
             .map(
               (m) =>
                 `<tr><td style="border:1px solid #ddd;">${esc(m.name)}</td><td style="border:1px solid #ddd;font-weight:bold;">${esc(m.enrollmentId)}</td></tr>`,
             )
             .join("")}
         </table>`
      : "";
  const teamLine =
    registrationId && !isCaptain
      ? ""
      : registrationId
        ? `<p style="margin:4px 0;">${isEventEntry ? "Registration ID" : "Team Registration ID"}: <strong>${esc(registrationId)}</strong></p>`
        : "";
  return `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#222;">
    <div style="background:#0a1730;color:#ffffff;padding:20px 24px;border-radius:10px 10px 0 0;">
      <div style="font-size:22px;font-weight:bold;">Umang 2026-27</div>
      <div style="font-size:13px;color:#f5c542;">Patna Division Level</div>
      <div style="font-size:17px;font-weight:bold;color:#f5c542;">Organised by GEC Bhojpur</div>
    </div>
    <div style="border:1px solid #e3e3e3;border-top:none;padding:22px 24px;border-radius:0 0 10px 10px;">
      <p style="margin:0 0 10px;">Dear <strong>${esc(person.name)}</strong>,</p>
      <p style="margin:0 0 14px;">Thank you for registering for <strong>${esc(gameName)}</strong>${eventName ? ` (${esc(eventName)})` : ""} at Umang 2026-27. Your registration is confirmed.</p>
      <div style="background:#f7f7f5;border:1px dashed #0a1730;border-radius:8px;padding:14px 16px;text-align:center;margin:0 0 14px;">
        <div style="font-size:12px;letter-spacing:2px;color:#666;">YOUR ENROLLMENT ID</div>
        <div style="font-size:26px;font-weight:bold;color:#0a1730;">${esc(person.enrollmentId)}</div>
      </div>
      ${teamLine}
      <p style="margin:4px 0;">College: <strong>${esc(collegeName)}</strong></p>
      <p style="margin:4px 0;">Game: <strong>${esc(gameName)}</strong></p>
      ${teamRows}
      <p style="margin:16px 0 6px;font-weight:bold;color:#0a1730;">On the fest day (14, 15 &amp; 16 December 2026):</p>
      <ul style="margin:0;padding-left:18px;line-height:1.7;">
        <li>Show this Enrollment ID on your phone at the verification desk.</li>
        <li>Bring 2 passport-size photographs.</li>
        <li>Bring your <strong>original</strong> college ID card.</li>
        <li>Bring your <strong>original</strong> registration slip.</li>
        <li>${isEventEntry ? "Bring your college's original participant list." : "Team captains: bring your college's original team list."}</li>
      </ul>
      <p style="margin:16px 0 0;font-size:13px;color:#555;">Please keep this email safe. We look forward to seeing you at GEC Bhojpur.<br/>— Team Umang 2026-27, GEC Bhojpur</p>
      <div style="margin:18px 0 0;padding-top:12px;border-top:1px solid #e3e3e3;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
          <tr>
            <td width="64" align="left" valign="middle">
              <img src="${SITE_ORIGIN}/umang-logo.jpg" alt="Umang 2026-27" width="56" style="display:block;border:0;" />
            </td>
            <td align="center" valign="middle">
              <div style="font-size:13px;color:#555;">Umang 2026-27 &middot; Patna Division Level</div>
              <div style="font-size:17px;font-weight:bold;color:#0a1730;">Organised by GEC Bhojpur</div>
            </td>
            <td width="64" align="right" valign="middle">
              <img src="${SITE_ORIGIN}/college-logo.jpg" alt="Government Engineering College, Bhojpur" width="52" height="52" style="display:block;border:0;border-radius:50%;" />
            </td>
          </tr>
        </table>
      </div>
    </div>
  </div>`;
}

export async function sendRegistrationEmails(opts: {
  gameName: string;
  collegeName: string;
  eventName?: string;
  registrationId?: string;
  isTeam: boolean;
  isEventEntry?: boolean;
  people: MailPerson[];
}): Promise<void> {
  if (opts.people.length === 0) return;
  if (!emailConfigured()) {
    // Visible in Vercel Runtime Logs — NAMES/status only, never values.
    console.error(
      `[umang-email] SMTP not configured — SMTP_USER set: ${Boolean(SMTP_USER)}, SMTP_PASS set: ${Boolean(SMTP_PASS)}. Confirmation email skipped.`,
    );
    return;
  }
  const t = transporter();
  const jobs = opts.people.map((person, idx) =>
    t.sendMail({
      from: `"${FROM_NAME}" <${SMTP_USER}>`,
      to: person.email,
      subject: `Umang 2026-27 — Your Enrollment ID for ${opts.gameName}`,
      html: mailHtml({
        person,
        gameName: opts.gameName,
        collegeName: opts.collegeName,
        eventName: opts.eventName,
        registrationId: opts.registrationId,
        teamList: opts.isTeam ? opts.people : undefined,
        isCaptain: idx === 0,
        isEventEntry: opts.isEventEntry,
      }),
    }),
  );
  // One bad address must not stop the others.
  const results = await Promise.allSettled(jobs);
  results.forEach((r, i) => {
    if (r.status === "fulfilled") {
      console.log(`[umang-email] sent to ${opts.people[i].email}`);
    } else {
      // Reason only (auth failed / connection / rejected) — never the password.
      console.error(
        `[umang-email] FAILED to ${opts.people[i].email}: ${r.reason instanceof Error ? r.reason.message : String(r.reason)}`,
      );
    }
  });
}
