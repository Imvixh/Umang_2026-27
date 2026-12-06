"use client";

import { useEffect, useState } from "react";
import {
  eventConfigFor,
  isPairGameSlug,
  pairGameLimit,
  type Game,
} from "@/data/content";
import { compressImage } from "@/lib/compress-image";
import { COLLEGES } from "@/lib/colleges";
import CollegeLoginCard, {
  type CollegeSessionInfo,
  type GateSessionInfo,
} from "./CollegeLoginCard";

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
  // Event-first games (Athletics + Culture & Arts, user's design
  // 2026-12-06): no captain/lead anywhere — the form starts with the
  // college and a "Select Event" dropdown, and selecting an event
  // opens exactly that event's number of participant forms
  // (Participant 1..N, all mandatory). The one exception is an event
  // with no per-college limit (Culture "Others"): one participant
  // form plus an Add Participant button, no upper cap.
  const isEventGame = game.regType === "event";
  const eventConfig = isEventGame ? eventConfigFor(game.slug) : undefined;
  // Pair-entry games (Chess + Table Tennis, user fix 2026-12-06):
  // the individual form plus OPTIONAL extra players via
  // "Add Member" — Chess up to 2 people in one submission, Table
  // Tennis up to 4 (PAIR_GAME_LIMITS), and no "Captain" anywhere
  // in these forms.
  const isPairGame =
    game.regType === "individual" && isPairGameSlug(game.slug);
  const hasMembers = isTeam;
  const limit = game.limit ?? null;

  const [lead, setLead] = useState<Person>(emptyPerson());
  const [members, setMembers] = useState<Person[]>([emptyPerson()]);
  // Pair games only: the optional added players (Player 2 onwards).
  // Empty = a single-player submission, exactly as these forms
  // worked before.
  const [extras, setExtras] = useState<Person[]>([]);
  const [participants, setParticipants] = useState<Person[]>([emptyPerson()]);
  const [event, setEvent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<SuccessData | null>(null);
  // College login gate (user's design, 2026-12-06): the form opens
  // only for a visitor logged in with one of the 6 college accounts,
  // and the college is then LOCKED to that account — there is no
  // college select any more. The register API re-derives the college
  // from the session server-side; this state is only the display half.
  // The organiser's master login (UMANGADMIN) is the one exception:
  // the form opens with a college PICKER (all 6 colleges, Bhojpur by
  // default) and submissions are accepted for the picked college, so
  // the organiser can test every college's complete flow himself.
  const [gate, setGate] = useState<GateSessionInfo | null>(null);
  const [pickedCollegeId, setPickedCollegeId] = useState<number>(
    COLLEGES[0].id,
  );
  const [sessionLoaded, setSessionLoaded] = useState(false);

  const isOrganiser = gate?.type === "organiser";
  // The college the form currently works for: the locked college of a
  // college session, or the picked college of the organiser session.
  const college: CollegeSessionInfo | null =
    gate?.type === "college"
      ? gate.college
      : gate?.type === "organiser"
        ? (COLLEGES.find((c) => c.id === pickedCollegeId) ?? COLLEGES[0])
        : null;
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
    fetch("/api/college-session", { cache: "no-store" })
      .then((r) => r.json())
      .then(
        (d: {
          college?: CollegeSessionInfo | null;
          organiser?: boolean;
          username?: string;
        }) => {
          if (!alive) return;
          if (d?.organiser) {
            setGate({
              type: "organiser",
              username: d.username || "UMANGADMIN",
            });
          } else if (d?.college) {
            setGate({ type: "college", college: d.college });
          } else {
            setGate(null);
          }
          setSessionLoaded(true);
        },
      )
      .catch(() => {
        if (alive) setSessionLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const updateLead = (patch: Partial<Person>) =>
    setLead((p) => ({ ...p, ...patch }));
  const updateMember = (i: number, patch: Partial<Person>) =>
    setMembers((ms) => ms.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const updateExtra = (i: number, patch: Partial<Person>) =>
    setExtras((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const updateParticipant = (i: number, patch: Partial<Person>) =>
    setParticipants((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  // The participant count of the currently selected event (undefined
  // event = none selected yet; undefined limit = the event has no
  // per-college cap, e.g. Culture "Others").
  const eventLimit =
    isEventGame && event ? eventConfig?.limits[event] : undefined;
  const eventUnlimited = isEventGame && event !== "" && eventLimit === undefined;

  const onEventChange = (ev: string) => {
    setEvent(ev);
    if (!isEventGame) return;
    const n = ev ? eventConfig?.limits[ev] : undefined;
    setParticipants((ps) => {
      // Limited event: exactly N forms, keeping whatever is already
      // typed in the forms that stay. Unlimited event: keep the
      // current forms (at least one).
      const target = n ?? Math.max(ps.length, 1);
      const next = ps.slice(0, target);
      while (next.length < target) next.push(emptyPerson());
      return next;
    });
  };

  const addParticipant = () =>
    setParticipants((ps) => [...ps, emptyPerson()]);
  const removeParticipant = (i: number) =>
    setParticipants((ps) => ps.filter((_, j) => j !== i));

  const squadFull = limit !== null && members.length >= limit;

  const addMember = () => {
    if (squadFull) return;
    setMembers((ms) => [...ms, emptyPerson()]);
  };
  const removeMember = (i: number) =>
    setMembers((ms) => ms.filter((_, j) => j !== i));

  // Pair games: added players are capped per game — Chess takes
  // Player 1 + 1, Table Tennis Player 1 + 3 (PAIR_GAME_LIMITS).
  const pairMax = isPairGame ? (pairGameLimit(game.slug) ?? 1) : 1;
  const pairFull = extras.length >= pairMax - 1;
  const addExtra = () => {
    if (pairFull) return;
    setExtras((xs) => [...xs, emptyPerson()]);
  };
  const removeExtra = (i: number) =>
    setExtras((xs) => xs.filter((_, j) => j !== i));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!college) {
      setError("Please log in with your college login first.");
      return;
    }
    if (isEventGame && !event) {
      setError(`Please select the event for ${game.name} first.`);
      return;
    }
    const people = isEventGame
      ? participants
      : hasMembers
        ? [lead, ...members]
        : // Individual games submit just the lead; pair games add the
          // optional Player 2 when one was added (extras stays empty
          // for every other individual game).
          [lead, ...extras];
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
          // For a college login this is display only — the server
          // derives the college from the session and rejects a
          // mismatch. For the organiser master login (UMANGADMIN) the
          // server records the registration for this picked college.
          collegeId: college.id,
          event: isEventGame ? event : undefined,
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
                  {isEventGame || isPairGame ? (
                    <b>Registration ID</b>
                  ) : (
                    <>
                      <b>Team Registration ID</b> (captain)
                    </>
                  )}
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

  if (!sessionLoaded) {
    return (
      <div className="reg-form" role="status">
        <p className="sub" style={{ margin: 0 }}>
          Loading…
        </p>
      </div>
    );
  }

  if (!gate) {
    return <CollegeLoginCard gameName={game.name} onLogin={setGate} />;
  }

  // Past the gate a working college always exists: the locked college
  // of a college session, or the picked college of the organiser
  // session (the derivation above falls back to Bhojpur).
  const formCollege: CollegeSessionInfo = college ?? COLLEGES[0];

  const leadLabels = isTeam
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

  const collegeField = (
    <div className="f-field full">
      <label>{isTeam ? "College (Captain's College)" : "College"}</label>
      {isOrganiser ? (
        <select
          value={pickedCollegeId}
          onChange={(e) => setPickedCollegeId(Number(e.target.value))}
          aria-label="College (organiser — pick any college to test its form)"
        >
          {COLLEGES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      ) : (
        <div className="locked-college" aria-readonly="true">
          <b>{formCollege.name}</b>
          <span>
            Locked to your college login — this cannot be changed. To
            register for another college, log out and log in with that
            college&apos;s login.
          </span>
        </div>
      )}
    </div>
  );

  return (
    <form
      className={`reg-form${busy ? " reg-busy" : ""}`}
      onSubmit={onSubmit}
    >
      {isOrganiser && (
        <div className="organiser-note" role="note">
          <b>Organiser Login — UMANGADMIN</b>
          <span>
            You are logged in with the organiser&apos;s master login. Pick
            any college below to open and test its form — a submission
            from this login is recorded for the college you pick.
          </span>
        </div>
      )}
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
      {isEventGame && (
        <>
          <h3>Register for {game.name}</h3>
          <p className="sub">
            First select your event — the participant forms for that
            event open below, and all its participants register together
            in this one form. Every participant gets their own
            Enrollment ID on their own email. All fields marked * are
            mandatory, including passport-size photo, college ID card
            photo and registration slip photo for every participant.
          </p>
        </>
      )}
      {!hasMembers && !isEventGame && (
        <>
          <h3>Register for {game.name}</h3>
          {isPairGame ? (
            <p className="sub">
              Fill your own details below as Player 1. Registering
              together with other players? Add them one by one with
              Add Member — up to {pairMax} players in total (including
              you) can register together in this same form. On
              submission, every player gets their own Enrollment ID on
              their own email. All fields marked * are mandatory,
              including passport-size photo, college ID card photo and
              registration slip photo for every player.
            </p>
          ) : (
            <p className="sub">
              Every student fills their own form. On submission, your
              Enrollment ID appears on screen and is sent to your email — the
              same ID works for all your games. All fields marked * are
              mandatory, including passport-size photo, college ID card photo
              and registration slip photo.
            </p>
          )}
          {isPairGame && <h4 className="cap-head">Player 1</h4>}
        </>
      )}

      {isEventGame ? (
        <div className="f-grid">
          {collegeField}
          <div className="f-field full">
            <label>Select Event *</label>
            <select
              required
              value={event}
              onChange={(e) => onEventChange(e.target.value)}
            >
              <option value="">Select Event</option>
              {(eventConfig?.events ?? []).map((ev) => (
                <option key={ev} value={ev}>
                  {ev}
                </option>
              ))}
            </select>
          </div>
        </div>
      ) : (
        <div className="f-grid">
          <PersonFields person={lead} update={updateLead} labels={leadLabels} />
          {collegeField}
        </div>
      )}

      {isPairGame && (
        <>
          <div>
            {extras.map((x, i) => (
              <div className="member-box" key={i}>
                <h4>
                  {`Player ${i + 2}`}
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    style={{
                      float: "right",
                      minHeight: 36,
                      padding: "5px 12px",
                      fontSize: ".78rem",
                    }}
                    onClick={() => removeExtra(i)}
                  >
                    Remove
                  </button>
                </h4>
                <p
                  style={{
                    margin: "0 0 12px",
                    color: "var(--ink-soft)",
                    fontSize: ".86rem",
                  }}
                >
                  {isOrganiser
                    ? "Players belong to the college picked above — college is not asked again for each player. All fields below are mandatory."
                    : "College is locked to the college you logged in with — players are only from that same college, so college is not asked again. All fields below are mandatory."}
                </p>
                <div className="f-grid">
                  <PersonFields
                    person={x}
                    update={(patch) => updateExtra(i, patch)}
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
              onClick={addExtra}
              disabled={pairFull}
            >
              + Add Member
            </button>
            <span
              className={`games-note${pairFull ? " squad-full" : ""}`}
              style={{ alignSelf: "center" }}
            >
              {pairFull
                ? "Player Limit Reached"
                : `${extras.length} / ${pairMax - 1} players added (Player 1 not counted)`}
            </span>
          </div>
        </>
      )}

      {isEventGame && !event && (
        <p className="sub" style={{ marginTop: 16 }}>
          Select an event above — the participant forms for that event
          will open here.
        </p>
      )}

      {isEventGame && event && (
        <>
          <div>
            {participants.map((p, i) => (
              <div className="member-box" key={i}>
                <h4>
                  Participant {i + 1}
                  {eventUnlimited && participants.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-line btn-sm"
                      style={{
                        float: "right",
                        minHeight: 36,
                        padding: "5px 12px",
                        fontSize: ".78rem",
                      }}
                      onClick={() => removeParticipant(i)}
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
                  {isOrganiser
                    ? "Participants belong to the college picked above — college is not asked again for each participant. All fields below are mandatory."
                    : "College is locked to the college you logged in with — participants are only from that same college, so college is not asked again. All fields below are mandatory."}
                </p>
                <div className="f-grid">
                  <PersonFields
                    person={p}
                    update={(patch) => updateParticipant(i, patch)}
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
          {eventUnlimited && (
            <div className="gp-cta-row">
              <button
                type="button"
                className="btn btn-navy btn-sm"
                onClick={addParticipant}
              >
                + Add Participant
              </button>
              <span
                className="games-note"
                style={{ alignSelf: "center" }}
              >
                {participants.length} participant
                {participants.length > 1 ? "s" : ""} added
              </span>
            </div>
          )}
        </>
      )}

      {hasMembers && (
        <>
          <div>
            {members.map((m, i) => (
              <div className="member-box" key={i}>
                <h4>
                  {`Player ${i + 1}`}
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
                  {isOrganiser
                    ? "Members belong to the college picked above — college is not asked again for each member. All fields below are mandatory."
                    : "College is locked to the college you logged in with — members are only from that same college, so college is not asked again. All fields below are mandatory."}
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
