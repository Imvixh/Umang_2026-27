"use client";

import { useEffect, useState } from "react";
import { COLLEGES } from "@/lib/colleges";
import { CULTURE_EVENTS, type Game } from "@/data/content";
import { compressImage } from "@/lib/compress-image";

interface Person {
  fullName: string;
  rollNumber: string;
  registrationNumber: string;
  email: string;
  phone: string;
  photo: File | null;
  idCard: File | null;
  slip: File | null;
}

const emptyPerson = (): Person => ({
  fullName: "",
  rollNumber: "",
  registrationNumber: "",
  email: "",
  phone: "",
  photo: null,
  idCard: null,
  slip: null,
});

function TextField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <div className="f-field">
      <label>{label} *</label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        required
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function FileField({
  label,
  onChange,
}: {
  label: string;
  onChange: (f: File | null) => void;
}) {
  return (
    <div className="f-field">
      <label>{label} *</label>
      <input
        type="file"
        accept="image/*"
        required
        onChange={(e) => onChange(e.target.files?.[0] ?? null)}
      />
    </div>
  );
}

function PersonFields({
  person,
  update,
  labels,
}: {
  person: Person;
  update: (patch: Partial<Person>) => void;
  labels: { photo: string; idCard: string; slip: string };
}) {
  return (
    <>
      <TextField label="Full Name" value={person.fullName} placeholder="Full name" onChange={(v) => update({ fullName: v })} />
      <TextField label="Roll Number" value={person.rollNumber} placeholder="College roll number" onChange={(v) => update({ rollNumber: v })} />
      <TextField label="Registration Number" value={person.registrationNumber} placeholder="College registration number" onChange={(v) => update({ registrationNumber: v })} />
      <TextField label="Email ID" type="email" value={person.email} placeholder="Email address" onChange={(v) => update({ email: v })} />
      <TextField label="Phone Number" type="tel" value={person.phone} placeholder="10-digit mobile number" onChange={(v) => update({ phone: v })} />
      <FileField label={labels.photo} onChange={(f) => update({ photo: f })} />
      <FileField label={labels.idCard} onChange={(f) => update({ idCard: f })} />
      <FileField label={labels.slip} onChange={(f) => update({ slip: f })} />
    </>
  );
}

interface SuccessData {
  registrationId?: string;
  people: { name: string; enrollmentId: string }[];
}

export default function RegistrationForm({ game }: { game: Game }) {
  const isTeam = game.regType === "team";
  const isGroup = game.regType === "group";
  const hasMembers = isTeam || isGroup;
  const limit = game.limit ?? null;

  const [lead, setLead] = useState<Person>(emptyPerson());
  const [members, setMembers] = useState<Person[]>([emptyPerson()]);
  const [collegeId, setCollegeId] = useState("");
  const [event, setEvent] = useState("");
  const [actTitle, setActTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<SuccessData | null>(null);
  // Admin Open/Close switch: when the dashboard toggle is OFF, the form
  // swaps itself for a closed notice. The register API blocks closed
  // submissions server-side too — this check is only the display half.
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/registration-status", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { open?: boolean }) => {
        if (alive && d && d.open === false) setClosed(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const updateLead = (patch: Partial<Person>) =>
    setLead((p) => ({ ...p, ...patch }));
  const updateMember = (i: number, patch: Partial<Person>) =>
    setMembers((ms) => ms.map((m, j) => (j === i ? { ...m, ...patch } : m)));

  const squadFull = limit !== null && members.length >= limit;

  const addMember = () => {
    if (squadFull) return;
    setMembers((ms) => [...ms, emptyPerson()]);
  };
  const removeMember = (i: number) =>
    setMembers((ms) => ms.filter((_, j) => j !== i));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const people = hasMembers ? [lead, ...members] : [lead];
    for (const p of people) {
      if (!/^[6-9][0-9]{9}$/.test(p.phone.trim())) {
        setError(
          `Please check the phone number for ${p.fullName || "every participant"} — it must be a 10-digit Indian mobile number.`,
        );
        return;
      }
      if (!p.photo || !p.idCard || !p.slip) {
        setError(
          `Passport photo, college ID card photo and registration slip are compulsory for every participant (${p.fullName || "missing documents"}).`,
        );
        return;
      }
    }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append(
        "meta",
        JSON.stringify({
          gameSlug: game.slug,
          collegeId: Number(collegeId),
          event: isGroup ? event : undefined,
          actTitle: isGroup ? actTitle : undefined,
          people: people.map((p) => ({
            fullName: p.fullName.trim(),
            rollNumber: p.rollNumber.trim(),
            registrationNumber: p.registrationNumber.trim(),
            email: p.email.trim(),
            phone: p.phone.trim(),
          })),
        }),
      );
      for (let i = 0; i < people.length; i++) {
        const p = people[i];
        const [photo, idCard, slip] = await Promise.all([
          compressImage(p.photo!),
          compressImage(p.idCard!),
          compressImage(p.slip!),
        ]);
        fd.append(`p${i}_photo`, photo, "passport.jpg");
        fd.append(`p${i}_idcard`, idCard, "idcard.jpg");
        fd.append(`p${i}_slip`, slip, "slip.jpg");
      }
      const res = await fetch("/api/register", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(
          data.error ||
            "Registration could not be submitted. Please try again.",
        );
        return;
      }
      setSuccess(data as SuccessData);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Network problem — please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (success) {
    return (
      <div className="reg-success" role="status">
        <h3>Registration Submitted — {game.name}</h3>
        <p>
          Your registration has been recorded. Please note down the ID(s)
          below and keep them safe — show your Enrollment ID at the college
          verification desk on the fest day.
        </p>
        <table>
          <tbody>
            {success.registrationId && (
              <tr>
                <td>
                  <b>Team Registration ID</b> (captain)
                </td>
                <td>
                  <b>{success.registrationId}</b>
                </td>
              </tr>
            )}
            {success.people.map((p) => (
              <tr key={p.enrollmentId}>
                <td>{p.name}</td>
                <td>
                  <b>{p.enrollmentId}</b>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (closed) {
    return (
      <div className="reg-closed" role="status">
        <h3>Registration Closed</h3>
        <p>
          Online registration for {game.name} at Umang 2026–27 is currently
          closed. For any help, please contact the {game.name} coordinator —
          the contact details are on this page.
        </p>
      </div>
    );
  }

  const leadLabels = isGroup
    ? {
        photo: "Passport-size Photo (Lead Performer)",
        idCard: "College ID Card Photo (Lead Performer)",
        slip: "Registration Slip Photo (Lead Performer)",
      }
    : isTeam
      ? {
          photo: "Passport-size Photo (Captain)",
          idCard: "College ID Card Photo (Captain)",
          slip: "Registration Slip Photo (Captain)",
        }
      : {
          photo: "Passport-size Photo",
          idCard: "College ID Card Photo",
          slip: "Registration Slip Photo",
        };

  return (
    <form
      className={`reg-form${busy ? " reg-busy" : ""}`}
      onSubmit={onSubmit}
    >
      {isTeam && (
        <>
          <h3>Register Your Team</h3>
          <p className="sub">
            Only the captain fills this form — add every player one by one
            with Add Member, and keep each player&apos;s photo, ID card and
            registration slip ready. On submission, one Registration ID for
            the whole team is sent to the captain&apos;s email.
          </p>
          <h4 className="cap-head">Captain</h4>
        </>
      )}
      {isGroup && (
        <>
          <h3>Register Your Act</h3>
          <p className="sub">
            Group and solo entries are both welcome. Add every performer one
            by one with Add Member — on submission, one Registration ID for
            the act is sent to the lead performer&apos;s email. All fields
            marked * are mandatory.
          </p>
          <h4 className="cap-head">Lead Performer</h4>
        </>
      )}
      {!hasMembers && (
        <>
          <h3>Register for {game.name}</h3>
          <p className="sub">
            Every student fills their own form. On submission, your
            Enrollment ID appears on screen and is sent to your email — the
            same ID works for all your games. All fields marked * are
            mandatory, including passport-size photo, college ID card photo
            and registration slip photo.
          </p>
        </>
      )}

      <div className="f-grid">
        <PersonFields person={lead} update={updateLead} labels={leadLabels} />
        {isGroup && (
          <TextField
            label="Act / Performance Title"
            value={actTitle}
            placeholder="e.g. Group Dance — Folk"
            onChange={setActTitle}
          />
        )}
        <div className="f-field full">
          <label>
            {isTeam ? "College (Captain's College)" : "College"} *
          </label>
          <select
            required
            value={collegeId}
            onChange={(e) => setCollegeId(e.target.value)}
          >
            <option value="">Select your college</option>
            {COLLEGES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        {isGroup && (
          <div className="f-field full">
            <label>Select Event *</label>
            <select
              required
              value={event}
              onChange={(e) => setEvent(e.target.value)}
            >
              <option value="">Select Event</option>
              {CULTURE_EVENTS.map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {hasMembers && (
        <>
          <div>
            {members.map((m, i) => (
              <div className="member-box" key={i}>
                <h4>
                  {isGroup ? `Performer ${i + 1}` : `Player ${i + 1}`}
                  {members.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      style={{
                        float: "right",
                        minHeight: 36,
                        padding: "5px 12px",
                        fontSize: ".78rem",
                      }}
                      onClick={() => removeMember(i)}
                    >
                      Remove
                    </button>
                  )}
                </h4>
                <p
                  style={{
                    margin: "0 0 12px",
                    color: "var(--ink-soft)",
                    fontSize: ".86rem",
                  }}
                >
                  College is the same as the{" "}
                  {isGroup ? "lead performer's" : "captain's"} selected
                  college — members are only from that same college, so
                  college is not asked again. All fields below are mandatory.
                </p>
                <div className="f-grid">
                  <PersonFields
                    person={m}
                    update={(patch) => updateMember(i, patch)}
                    labels={{
                      photo: "Passport-size Photo",
                      idCard: "College ID Card Photo",
                      slip: "Registration Slip Photo",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="gp-cta-row">
            <button
              type="button"
              className="btn btn-navy btn-sm"
              onClick={addMember}
              disabled={squadFull}
            >
              + Add Member
            </button>
            <span
              className={`games-note${squadFull ? " squad-full" : ""}`}
              style={{ alignSelf: "center" }}
            >
              {squadFull
                ? "Squad Full — Limit Reached"
                : isGroup
                  ? `${members.length + 1} performer${members.length + 1 > 1 ? "s" : ""} added`
                  : limit !== null
                    ? `${members.length} / ${limit} players added (captain not counted)`
                    : `${members.length} players added (captain not counted)`}
            </span>
          </div>
        </>
      )}

      <div className="gp-cta-row">
        <button type="submit" className="btn btn-red" disabled={busy}>
          {busy ? "Submitting…" : "Submit Registration"}
        </button>
      </div>
      {error && (
        <div className="reg-error" role="alert">
          {error}
        </div>
      )}
    </form>
  );
}
