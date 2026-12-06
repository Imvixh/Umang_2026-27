import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { missingServerKeys } from "@/lib/config";
import { getRegistrationOpen } from "@/lib/settings";
import {
  getCollegeSession,
  getOrganiserSession,
} from "@/lib/college-session";
import {
  gameBySlug,
  eventConfigFor,
  isPairGameSlug,
  pairGameLimit,
} from "@/data/content";
import { collegeById, type College } from "@/lib/colleges";
import { sendRegistrationEmails } from "@/lib/email";

export const runtime = "nodejs";
export const maxDuration = 60;

interface PersonInput {
  fullName: string;
  rollNumber: string;
  registrationNumber: string;
  email: string;
  phone: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[6-9][0-9]{9}$/;

function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req: Request) {
  const missing = missingServerKeys();
  if (missing.length > 0) {
    return bad(
      `Registration is not open yet — the server is missing configuration (${missing.join(", ")}). Please inform the organising team.`,
      503,
    );
  }
  const db = createAdminClient();
  if (!db) return bad("Registration is not open yet.", 503);

  // Admin Open/Close switch (dashboard toggle). Fail-open inside the
  // helper: only an explicit "closed" setting blocks a registration.
  if (!(await getRegistrationOpen())) {
    return bad(
      "Registration is currently closed. Please contact the organising team for help.",
      403,
    );
  }

  // College login gate (user's design, 2026-12-06) — the real security
  // lives here, not in the hidden form: a registration is accepted
  // ONLY from a visitor logged in with one of the 6 college accounts,
  // or with the organiser's master gate login (UMANGADMIN — see the
  // college derivation below). For college accounts the college is
  // derived from the session, never trusted from the client. The
  // admin session is NEITHER a college session nor the master login
  // (getCollegeSession matches only the college account emails, and
  // admin stays ADMIN_EMAIL + TOTP).
  const collegeSession = await getCollegeSession();
  const organiserSession = await getOrganiserSession();
  if (!collegeSession && !organiserSession) {
    return bad(
      "Please log in with your college login to register. Registration is open only through your college.",
      401,
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return bad("Could not read the submitted form. Please try again.");
  }

  let meta: {
    gameSlug: string;
    collegeId?: number;
    event?: string;
    actTitle?: string;
    people: PersonInput[];
  };
  try {
    meta = JSON.parse(String(form.get("meta") || ""));
  } catch {
    return bad("The form data was incomplete. Please fill the form again.");
  }

  const game = gameBySlug(meta.gameSlug);
  if (!game) return bad("Unknown game.");
  // College derivation. For the 6 COLLEGE accounts the college comes
  // from the login session ONLY: a client-sent collegeId that
  // disagrees with the session is rejected outright; a missing one is
  // fine — the session decides. The ONE exception is the organiser's
  // master gate login (UMANGADMIN, user-confirmed 2026-12-06): it is
  // tied to no college, so for this account alone the college is the
  // one picked in the form — and it must be a real college id. The
  // organiser uses it to test the complete flow for every college.
  let college: College;
  if (collegeSession) {
    college = collegeSession.college;
    if (meta.collegeId != null && Number(meta.collegeId) !== college.id) {
      return bad(
        "This registration does not match the college you logged in with. Please log out and log in with the correct college login.",
        403,
      );
    }
  } else {
    const picked = collegeById(Number(meta.collegeId));
    if (!picked) {
      return bad("Please select a college in the form and try again.");
    }
    college = picked;
  }

  const isTeamLike =
    game.regType === "team" ||
    game.regType === "group" ||
    game.regType === "event";
  // Event-first games (Athletics + Culture & Arts): the form is a
  // "Select Event" dropdown followed by exactly that event's number
  // of participant forms — no captain/lead. Storage reuses the team
  // tables (teams + team_members with event_name), with Participant 1
  // as the primary record in teams.captain_id.
  const eventCfg = eventConfigFor(game.slug);
  const isEventGame = game.regType === "event" && eventCfg !== undefined;
  // Pair-entry games (Chess + Table Tennis, user fix 2026-12-06):
  // individual games whose form also accepts OPTIONAL extra players
  // via Add Member — Chess at most 2 people per submission, Table
  // Tennis at most 4 (PAIR_GAME_LIMITS in src/data/content.ts). A
  // multi-player submission is stored with the team tables (Player 1
  // as the primary record) but has NO captain anywhere.
  const isPairGame =
    game.regType === "individual" && isPairGameSlug(game.slug);
  const pairMax = isPairGame ? (pairGameLimit(game.slug) ?? 1) : 1;
  const people = meta.people || [];
  if (people.length === 0) return bad("No participant details were received.");
  if (!isTeamLike && !isPairGame && people.length !== 1)
    return bad("Individual games take one registration per student.");
  if (isPairGame && people.length > pairMax) {
    return bad(
      `${game.name} takes at most ${pairMax} players in one registration form — Player 1 plus ${pairMax - 1} added with Add Member.`,
    );
  }
  if (isTeamLike && game.limit != null && people.length - 1 > game.limit) {
    return bad(
      `Squad limit reached — a ${game.name} team can have the captain plus ${game.limit} players.`,
    );
  }
  if (game.regType === "group" && !meta.event)
    return bad("Please select the event for Culture & Arts.");
  if (isEventGame) {
    if (!meta.event || !eventCfg.events.includes(meta.event))
      return bad(`Please select the event for ${game.name}.`);
    // A limited event takes exactly its per-college number of
    // participants in one submission — never more (the seat check
    // below also caps the college's total across submissions).
    const evLimit = eventCfg.limits[meta.event];
    if (evLimit !== undefined && people.length > evLimit) {
      return bad(
        `${meta.event} takes ${evLimit} participants per college — please register ${evLimit} participants in this form.`,
      );
    }
  }

  for (let i = 0; i < people.length; i++) {
    const p = people[i];
    if (
      !p.fullName?.trim() ||
      !p.rollNumber?.trim() ||
      !p.registrationNumber?.trim() ||
      !EMAIL_RE.test(p.email || "") ||
      !PHONE_RE.test(p.phone || "")
    ) {
      return bad(
        `Please check the details of ${p.fullName || `participant ${i + 1}`} — name, roll number, registration number, a valid email and a 10-digit mobile number are all required.`,
      );
    }
    for (const kind of ["photo", "idcard", "slip"] as const) {
      const f = form.get(`p${i}_${kind}`);
      if (!(f instanceof File) || f.size === 0) {
        return bad(
          `Passport photo, college ID card photo and registration slip are compulsory for every participant (${p.fullName}).`,
        );
      }
      if (f.size > 8 * 1024 * 1024) {
        return bad(
          `One of ${p.fullName}'s files is too large. Please upload a smaller photo.`,
        );
      }
    }
  }

  // Game row from the database (source of truth for ids)
  const { data: gameRow, error: gameErr } = await db
    .from("games")
    .select("id")
    .eq("slug", game.slug)
    .single();
  if (gameErr || !gameRow) {
    return bad(
      "Registration for this game is not open yet. Please try again later.",
      503,
    );
  }

  // Per-college event seat limits (organiser's rule, user-confirmed
  // 2026-12-06): each college may field only a fixed number of
  // participants in each Athletics / Culture & Arts event (see
  // GAME_EVENT_CONFIG in src/data/content.ts; an event with no limit
  // entry — Culture "Others" — skips this check). The chosen event is
  // stored on the team row (teams.event_name, migration
  // 20261205000003); a submission's participants are its primary
  // record (teams.captain_id — Participant 1 for these games) plus
  // its team_members, and a participant belongs to a college via
  // students.college_id. Count = this college's participants already
  // registered for THIS game + THIS event; the new form is rejected
  // when it would take the college over the event limit.
  if (eventCfg && meta.event) {
    const seatLimit = eventCfg.limits[meta.event];
    if (seatLimit !== undefined) {
      const { data: eventTeams } = await db
        .from("teams")
        .select("id, captain_id")
        .eq("game_id", gameRow.id)
        .eq("event_name", meta.event);
      const teams = (eventTeams ?? []) as {
        id: string;
        captain_id: string;
      }[];
      let seatsTaken = 0;
      if (teams.length > 0) {
        const { data: memberRows } = await db
          .from("team_members")
          .select("student_id")
          .in(
            "team_id",
            teams.map((t) => t.id),
          );
        const participantIds = [
          ...new Set([
            ...teams.map((t) => t.captain_id),
            ...((memberRows ?? []) as { student_id: string }[]).map(
              (m) => m.student_id,
            ),
          ]),
        ];
        const { count } = await db
          .from("students")
          .select("id", { count: "exact", head: true })
          .eq("college_id", college.id)
          .in("id", participantIds);
        seatsTaken = count ?? 0;
      }
      if (seatsTaken + people.length > seatLimit) {
        return bad(
          `All seats for ${meta.event} from your college are filled — only ${seatLimit} participants per college are allowed in this event. Please contact the ${game.name} coordinator.`,
          409,
        );
      }
    }
  }

  // Identity rule (organiser's rule, 2026-12-05, revised in the same call):
  // a person is the SAME student when FOUR things match together — name AND
  // roll number AND registration number AND college. Only then is the
  // existing Enrollment ID reused across games. Email and phone are NOT
  // part of identity (a student may type a different email/phone in another
  // game's form and is still the same person). If any of the four differs,
  // it is a different student and a new Enrollment ID is issued.
  // Duplicate = the same student (by this identity) registering again for
  // the SAME game; registering for a DIFFERENT game is always allowed.
  // Refinement (user's decision, 2026-12-06): for the two EVENT games
  // (Athletics + Culture & Arts) "the same game" means the same EVENT —
  // a student may enter several events of one game (Sprint 100 m and
  // Long Jump, Singing and Painting), always with the same Enrollment
  // ID, but never the same event twice. Enforced in the pre-check below
  // and, once migration 20261206000009 is run, by the per-event
  // uniqueness on registrations.
  const normText = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();
  interface StudentRow {
    id: string;
    enrollment_id: string;
    full_name: string;
    email: string;
    mobile: string;
    roll_number: string;
    registration_number: string;
  }
  const identityMatch = (s: StudentRow, p: PersonInput) =>
    normText(s.full_name) === normText(p.fullName) &&
    normText(s.roll_number) === normText(p.rollNumber) &&
    normText(s.registration_number) === normText(p.registrationNumber);
  // (college is matched by the college_id filter in the queries below.)

  async function findSamePerson(p: PersonInput): Promise<StudentRow | null> {
    const { data } = await db!
      .from("students")
      .select(
        "id, enrollment_id, full_name, email, mobile, roll_number, registration_number",
      )
      .eq("college_id", college!.id)
      .eq("registration_number", p.registrationNumber.trim());
    if (!data) return null;
    return (data as StudentRow[]).find((s) => identityMatch(s, p)) ?? null;
  }

  // Duplicate pre-check: same identity already registered for THIS game?
  // Event games (Athletics + Culture & Arts): the block is per game +
  // EVENT — a different event of the same game is fine, the same event
  // twice is not. "Already in this event" is decided two ways, mirroring
  // the seat-limit count above: (1) the student's registrations for this
  // game whose team carries this event — every participant gets such a
  // row (Participant 1 and added participants alike, pointing at their
  // team), where the team carries the event in teams.event_name, or in
  // its name when that column is missing (the insert fallback below);
  // (2) a direct scan of this event's teams + team_members for the
  // student, in case a member row ever exists without a registration.
  const eventTeamCarriesEvent = (t: {
    event_name: string | null;
    team_name: string;
  }) =>
    t.event_name === meta.event ||
    (t.event_name == null && t.team_name.endsWith(` — ${meta.event}`));

  async function alreadyInEvent(studentId: string): Promise<boolean> {
    const { data: regs } = await db!
      .from("registrations")
      .select("id, team_id")
      .eq("student_id", studentId)
      .eq("game_id", gameRow!.id);
    const teamIds = ((regs ?? []) as { team_id: string | null }[])
      .map((r) => r.team_id)
      .filter((t): t is string => !!t);
    if (teamIds.length > 0) {
      const { data: teamRows } = await db!
        .from("teams")
        .select("id, event_name, team_name")
        .in("id", teamIds);
      if (
        (
          (teamRows ?? []) as {
            event_name: string | null;
            team_name: string;
          }[]
        ).some(eventTeamCarriesEvent)
      ) {
        return true;
      }
    }
    const { data: evTeams } = await db!
      .from("teams")
      .select("id, captain_id")
      .eq("game_id", gameRow!.id)
      .eq("event_name", meta.event!);
    const teams = (evTeams ?? []) as { id: string; captain_id: string }[];
    if (teams.some((t) => t.captain_id === studentId)) return true;
    if (teams.length > 0) {
      const { data: mRows } = await db!
        .from("team_members")
        .select("student_id")
        .eq("student_id", studentId)
        .in(
          "team_id",
          teams.map((t) => t.id),
        );
      if ((mRows ?? []).length > 0) return true;
    }
    return false;
  }

  for (const p of people) {
    const same = await findSamePerson(p);
    if (!same) continue;
    if (isEventGame && meta.event) {
      if (await alreadyInEvent(same.id)) {
        return bad(
          `${same.full_name} is already registered for ${meta.event} in ${game.name}. One student can register only once for the same event — but they can still take part in other events of ${game.name}. If you think this is an error, please contact the ${game.name} coordinator directly.`,
          409,
        );
      }
      continue;
    }
    const { data: reg } = await db
      .from("registrations")
      .select("id")
      .eq("student_id", same.id)
      .eq("game_id", gameRow.id)
      .maybeSingle();
    if (reg) {
      return bad(
        `${same.full_name} is already registered for ${game.name}. One student can register only once for the same game. If you think this is an error, please contact the ${game.name} coordinator directly.`,
        409,
      );
    }
  }

  async function nextNumber(code: string): Promise<number | null> {
    const { data, error } = await db!.rpc("next_enrollment_number", {
      p_code: code,
    });
    if (!error && typeof data === "number") return data;
    return null; // counter migration not run yet — caller falls back
  }

  async function newEnrollmentId(): Promise<string> {
    const n = await nextNumber(college!.code);
    if (n !== null) return `${college!.code}-${n}`;
    // Fallback (migration 20261205000002 not run): random 5-digit suffix;
    // the unique constraint on enrollment_id keeps IDs collision-free and
    // the insert loop below retries on a clash.
    return `${college!.code}-${10000 + Math.floor(Math.random() * 89999)}`;
  }

  async function upload(file: File, path: string, bucket: string) {
    const buf = Buffer.from(await file.arrayBuffer());
    const { error } = await db!
      .storage.from(bucket)
      .upload(path, buf, {
        contentType: file.type || "image/jpeg",
        upsert: true,
      });
    if (error) throw new Error(`upload failed: ${error.message}`);
    return path;
  }

  const created: {
    name: string;
    enrollmentId: string;
    studentId: string;
    email: string;
  }[] = [];
  let registrationId: string | undefined;

  try {
    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      const regNo = p.registrationNumber.trim();

      // Reuse the existing student row ONLY on an identity match (name +
      // roll number + registration number + college — the same rule as the
      // duplicate check). No identity match = a different student, who gets
      // a new student record + a new Enrollment ID.
      const existing = await findSamePerson(p);
      if (existing) {
        created.push({
          name: p.fullName.trim(),
          enrollmentId: existing.enrollment_id,
          studentId: existing.id,
          email: p.email.trim(),
        });
        continue;
      }

      const base = `students/${college.code}/${encodeURIComponent(regNo)}`;
      const passportPath = await upload(
        form.get(`p${i}_photo`) as File,
        `${base}/passport.jpg`,
        "umang-photos",
      );
      const idCardPath = await upload(
        form.get(`p${i}_idcard`) as File,
        `${base}/id-card.jpg`,
        "umang-documents",
      );
      const slipPath = await upload(
        form.get(`p${i}_slip`) as File,
        `${base}/slip.jpg`,
        "umang-documents",
      );

      let student: { id: string; enrollment_id: string } | null = null;
      let lastError = "";
      for (let attempt = 0; attempt < 6 && !student; attempt++) {
        const enrollmentId = await newEnrollmentId();
        const { data, error } = await db
          .from("students")
          .insert({
            enrollment_id: enrollmentId,
            full_name: p.fullName.trim(),
            college_id: college.id,
            roll_number: p.rollNumber.trim(),
            registration_number: regNo,
            email: p.email.trim(),
            mobile: p.phone.trim(),
            passport_photo_path: passportPath,
            id_card_path: idCardPath,
            slip_path: slipPath,
          })
          .select("id, enrollment_id")
          .single();
        if (!error && data) student = data;
        else {
          lastError = error?.message || "insert failed";
          // Fallback: if the database still carries the OLD unique rule on
          // (college_id, registration_number) — migration 00006 not run yet —
          // an insert can clash. Reuse the clashing row ONLY if it is the
          // same identity (name + roll number + registration number +
          // college); otherwise keep the error. One person = one
          // Enrollment ID across many games; duplicate is only ever the
          // same person + the SAME game (registrations table) — or, for
          // event games, the same person + the same EVENT of that game.
          if (/duplicate key|unique/i.test(lastError)) {
            const { data: clashRows } = await db
              .from("students")
              .select(
                "id, enrollment_id, full_name, email, mobile, roll_number, registration_number",
              )
              .eq("college_id", college.id)
              .eq("registration_number", regNo);
            const clash = ((clashRows ?? []) as StudentRow[]).find((s) =>
              identityMatch(s, p),
            );
            if (clash) {
              student = { id: clash.id, enrollment_id: clash.enrollment_id };
              break;
            }
          }
        }
      }
      if (!student) throw new Error(lastError || "Could not save student.");

      await db
        .from("verifications")
        .insert({ student_id: student.id, status: "pending" });
      created.push({
        name: p.fullName.trim(),
        enrollmentId: student.enrollment_id,
        studentId: student.id,
        email: p.email.trim(),
      });
    }

    let teamId: string | null = null;

    // A pair-game submission with 2+ players is stored as a group
    // record too (Player 1 as the primary record in teams.captain_id,
    // the other players in team_members) — that linkage is what lets
    // the admin desk show the players together. A single-player
    // pair-game submission stays exactly the old individual flow:
    // no group record, no Registration ID.
    const isPairEntry = isPairGame && created.length > 1;

    if (isTeamLike || isPairEntry) {
      const captain = created[0];
      // Display name of the stored group record. Event games have no
      // captain/act: the record is simply the college's entry for
      // that event (Participant 1 is the primary record). Pair games
      // likewise: the record is the college's player group for the
      // game (Player 1 is the primary record) — never a captain's
      // team.
      const teamName = isEventGame
        ? `${college.name} — ${meta.event}`
        : isPairEntry
          ? `${college.name} — ${game.name} Players`
          : game.regType === "group"
            ? (meta.actTitle || "Culture & Arts Act").trim()
            : `${college.name} — ${game.name} Team`;
      let regId: string | null = null;
      const n = await nextNumber("TEAM");
      if (n !== null) regId = `UMANG27-TEAM-${n}`;
      for (let attempt = 0; attempt < 6 && !teamId; attempt++) {
        const candidate =
          regId ?? `UMANG27-TEAM-${10000 + Math.floor(Math.random() * 89999)}`;
        const { data: team, error } = await db
          .from("teams")
          .insert({
            registration_id: candidate,
            game_id: gameRow.id,
            team_name: teamName,
            captain_id: captain.studentId,
            ...(meta.event ? { event_name: meta.event } : {}),
          })
          .select("id, registration_id")
          .single();
        if (!error && team) {
          teamId = team.id;
          registrationId = team.registration_id;
        } else if (error && !/event_name/.test(error.message)) {
          // If the event_name column migration has not been run yet, retry
          // without it and fold the event into the team name instead.
          const { data: team2, error: err2 } = await db
            .from("teams")
            .insert({
              registration_id: candidate,
              game_id: gameRow.id,
              team_name: isEventGame
                ? teamName
                : game.regType === "group"
                  ? `${(meta.actTitle || "Culture & Arts Act").trim()} (${meta.event})`
                  : teamName,
              captain_id: captain.studentId,
            })
            .select("id, registration_id")
            .single();
          if (!err2 && team2) {
            teamId = team2.id;
            registrationId = team2.registration_id;
          }
        }
        regId = null; // next attempt (if any) uses a fresh random suffix
      }
      if (!teamId) throw new Error("Could not create the team record.");

      for (const member of created.slice(1)) {
        await db
          .from("team_members")
          .insert({ team_id: teamId, student_id: member.studentId });
      }
    }

    for (const person of created) {
      const row: {
        student_id: string;
        game_id: string;
        team_id: string | null;
        event_name?: string;
      } = {
        student_id: person.studentId,
        game_id: gameRow.id,
        team_id: teamId,
      };
      // Event games also record the event on the registration itself
      // (migration 20261206000009), so the database uniqueness is per
      // student + game + event and a different event of the same game
      // inserts cleanly. If that column has not been added yet, retry
      // without it — the team row still carries the event, and the old
      // per-game uniqueness keeps the old behaviour until the
      // migration is run.
      if (isEventGame && meta.event) row.event_name = meta.event;
      let { error } = await db.from("registrations").insert(row);
      if (error && row.event_name && /event_name/.test(error.message)) {
        delete row.event_name;
        ({ error } = await db.from("registrations").insert(row));
      }
      if (error) {
        return bad(
          isEventGame && meta.event
            ? `${person.name} is already registered for ${meta.event} in ${game.name}. One student can register only once for the same event — but they can still take part in other events of ${game.name}. If you think this is an error, please contact the ${game.name} coordinator directly.`
            : `${person.name} is already registered for ${game.name}. One student can register only once for the same game. If you think this is an error, please contact the ${game.name} coordinator directly.`,
          409,
        );
      }
    }

    // Confirmation emails — every participant gets their own Enrollment ID
    // on the email THEY gave in the form; the captain's mail also carries
    // the team Registration ID + the full team list. A mail failure must
    // never fail the registration, so this is fully guarded.
    try {
      await sendRegistrationEmails({
        gameName: game.name,
        collegeName: college.name,
        eventName: meta.event,
        registrationId,
        isTeam: isTeamLike || isPairEntry,
        // Pair entries reuse the event-entry mail wording: the group
        // list is headed "Participants" and the ID line reads
        // "Registration ID" — no captain wording in any mail.
        isEventEntry: isEventGame || isPairEntry,
        people: created.map((c) => ({
          name: c.name,
          email: c.email,
          enrollmentId: c.enrollmentId,
        })),
      });
    } catch (mailErr) {
      // SMTP not configured yet or a send failed — registration still stands.
      console.error(
        `[umang-email] unexpected mail error: ${mailErr instanceof Error ? mailErr.message : String(mailErr)}`,
      );
    }
  } catch (err) {
    return bad(
      `Registration could not be completed (${err instanceof Error ? err.message : "server error"}). Please try again.`,
      500,
    );
  }

  return NextResponse.json({
    registrationId,
    people: created.map((c) => ({
      name: c.name,
      enrollmentId: c.enrollmentId,
    })),
  });
}
