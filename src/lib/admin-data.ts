import "server-only";
import { createAdminClient } from "./supabase/admin";
import { COLLEGES } from "./colleges";
import { GAMES } from "@/data/content";

export interface DashboardData {
  totalStudents: number;
  totalTeams: number;
  verifiedCount: number;
  collegesParticipated: number;
  perCollege: { collegeId: number; students: number; teams: number }[];
  perGame: { slug: string; name: string; participants: number; teams: number }[];
}

type Db = NonNullable<ReturnType<typeof createAdminClient>>;

export async function getDashboardData(): Promise<DashboardData | null> {
  const db = createAdminClient();
  if (!db) return null;

  const [studentsRes, teamsRes, regsRes, verRes, gamesRes] = await Promise.all([
    db.from("students").select("id, college_id"),
    db.from("teams").select("id, game_id, captain_id"),
    db.from("registrations").select("student_id, game_id, team_id"),
    db.from("verifications").select("status"),
    db.from("games").select("id, slug"),
  ]);
  if (studentsRes.error) {
    // Log the real reason in the server terminal (dev console / Vercel logs)
    // so a red dashboard banner can be diagnosed instead of guessed.
    console.error(
      "[admin] students query failed:",
      studentsRes.error.code,
      studentsRes.error.message,
    );
    return null;
  }

  const students = studentsRes.data ?? [];
  const teams = teamsRes.data ?? [];
  const regs = regsRes.data ?? [];
  const gameSlugById = new Map(
    (gamesRes.data ?? []).map((g) => [g.id as string, g.slug as string]),
  );
  // Captain's college for team counts per college
  const collegeOfStudent = new Map(
    students.map((s) => [s.id as string, s.college_id as number]),
  );

  const perCollege = COLLEGES.map((c) => ({
    collegeId: c.id,
    students: students.filter((s) => s.college_id === c.id).length,
    teams: teams.filter(
      (t) => collegeOfStudent.get(t.captain_id as string) === c.id,
    ).length,
  }));

  const perGame = GAMES.map((g) => {
    const gameRegs = regs.filter(
      (r) => gameSlugById.get(r.game_id as string) === g.slug,
    );
    return {
      slug: g.slug,
      name: g.name,
      participants: gameRegs.length,
      teams: new Set(gameRegs.map((r) => r.team_id).filter(Boolean)).size,
    };
  });

  return {
    totalStudents: students.length,
    totalTeams: teams.length,
    verifiedCount: (verRes.data ?? []).filter((v) => v.status === "verified")
      .length,
    collegesParticipated: perCollege.filter((c) => c.students > 0).length,
    perCollege,
    perGame,
  };
}

export interface StudentRow {
  id: string;
  enrollment_id: string;
  full_name: string;
  roll_number: string;
  registration_number: string;
  email: string;
  mobile: string;
  college_id: number;
  created_at: string;
  games: string[];
  status: string;
}

async function attachGamesAndStatus(
  db: Db,
  rows: Record<string, unknown>[],
): Promise<StudentRow[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id as string);
  const [regsRes, gamesRes, verRes] = await Promise.all([
    db.from("registrations").select("student_id, game_id").in("student_id", ids),
    db.from("games").select("id, name"),
    db.from("verifications").select("student_id, status").in("student_id", ids),
  ]);
  const gameName = new Map(
    (gamesRes.data ?? []).map((g) => [g.id as string, g.name as string]),
  );
  const statusOf = new Map(
    (verRes.data ?? []).map((v) => [v.student_id as string, v.status as string]),
  );
  return rows.map((r) => ({
    id: r.id as string,
    enrollment_id: r.enrollment_id as string,
    full_name: r.full_name as string,
    roll_number: r.roll_number as string,
    registration_number: r.registration_number as string,
    email: r.email as string,
    mobile: r.mobile as string,
    college_id: r.college_id as number,
    created_at: r.created_at as string,
    games: (regsRes.data ?? [])
      .filter((x) => x.student_id === r.id)
      .map((x) => gameName.get(x.game_id as string) || "")
      .filter(Boolean),
    status: statusOf.get(r.id as string) || "pending",
  }));
}

export async function getCollegeStudents(
  collegeId: number,
): Promise<StudentRow[] | null> {
  const db = createAdminClient();
  if (!db) return null;
  const { data, error } = await db
    .from("students")
    .select("*")
    .eq("college_id", collegeId)
    .order("created_at", { ascending: true });
  if (error || !data) return null;
  return attachGamesAndStatus(db, data);
}

export async function searchStudent(enrollmentId: string) {
  const db = createAdminClient();
  if (!db) return null;
  const { data } = await db
    .from("students")
    .select("id")
    .eq("enrollment_id", enrollmentId.trim().toUpperCase())
    .maybeSingle();
  return data?.id ?? null;
}

export interface TeamMemberSummary {
  enrollmentId: string;
  fullName: string;
  status: string;
  hasLivePhoto: boolean;
  isCaptain: boolean;
}

/** Everything needed to render one student's ID card in the team print. */
export interface TeamPrintCard {
  enrollmentId: string;
  fullName: string;
  collegeId: number;
  rollNumber: string;
  registrationNumber: string;
  email: string;
  mobile: string;
  status: string;
  gameLine: string;
  teamRegistrationId: string | null;
  passportUrl: string | null;
  livePhotoUrl: string | null;
}

/** A team this student captains — member list + printable cards. */
export interface CaptainTeam {
  gameName: string;
  eventName: string | null;
  teamRegistrationId: string | null;
  teamName: string | null;
  members: TeamMemberSummary[];
  printCards: TeamPrintCard[];
}

export interface StudentDetail {
  id: string;
  enrollmentId: string;
  fullName: string;
  rollNumber: string;
  registrationNumber: string;
  email: string;
  mobile: string;
  collegeId: number;
  entries: {
    gameName: string;
    gameSlug: string;
    teamRegistrationId: string | null;
    teamName: string | null;
    eventName: string | null;
    isCaptain: boolean;
  }[];
  status: string;
  verifiedAt: string | null;
  docs: { passport: string | null; idCard: string | null; slip: string | null };
  livePhoto: string | null;
  captainTeams: CaptainTeam[];
}

export async function getStudentDetail(
  enrollmentId: string,
): Promise<StudentDetail | null> {
  const db = createAdminClient();
  if (!db) return null;
  const { data: s } = await db
    .from("students")
    .select("*")
    .eq("enrollment_id", enrollmentId.trim().toUpperCase())
    .maybeSingle();
  if (!s) return null;

  const [regsRes, gamesRes, verRes] = await Promise.all([
    db
      .from("registrations")
      .select("game_id, team_id")
      .eq("student_id", s.id),
    db.from("games").select("id, name, slug"),
    db
      .from("verifications")
      .select("*")
      .eq("student_id", s.id)
      .maybeSingle(),
  ]);
  const gameById = new Map(
    (gamesRes.data ?? []).map((g) => [
      g.id as string,
      { name: g.name as string, slug: g.slug as string },
    ]),
  );

  const entries: StudentDetail["entries"] = [];
  const captainTeamRefs: {
    teamId: string;
    gameName: string;
    eventName: string | null;
    teamRegistrationId: string | null;
    teamName: string | null;
  }[] = [];
  for (const r of regsRes.data ?? []) {
    let teamRegistrationId: string | null = null;
    let teamName: string | null = null;
    let eventName: string | null = null;
    let isCaptain = false;
    const g = gameById.get(r.game_id as string);
    if (r.team_id) {
      const { data: team } = await db
        .from("teams")
        .select("*")
        .eq("id", r.team_id)
        .maybeSingle();
      if (team) {
        teamRegistrationId = team.registration_id as string;
        teamName = team.team_name as string;
        eventName = (team.event_name as string) ?? null;
        isCaptain = team.captain_id === s.id;
        if (isCaptain) {
          captainTeamRefs.push({
            teamId: r.team_id as string,
            gameName: g?.name || "",
            eventName,
            teamRegistrationId,
            teamName,
          });
        }
      }
    }
    entries.push({
      gameName: g?.name || "",
      gameSlug: g?.slug || "",
      teamRegistrationId,
      teamName,
      eventName,
      isCaptain,
    });
  }

  async function sign(bucket: string, path: string | null) {
    if (!path) return null;
    const { data } = await db!.storage
      .from(bucket)
      .createSignedUrl(path, 60 * 60);
    return data?.signedUrl ?? null;
  }

  const ver = verRes.data;
  const [passport, idCard, slip, livePhoto] = await Promise.all([
    sign("umang-photos", s.passport_photo_path as string),
    sign("umang-documents", s.id_card_path as string),
    sign("umang-documents", s.slip_path as string),
    sign("umang-verification", (ver?.live_photo_path as string) ?? null),
  ]);

  // Teams this student captains (user rule, 2026-12-06): the captain's
  // detail page also carries his whole team for that game — member list
  // (name, Enrollment ID, verified status, live-photo presence) plus a
  // printable ID card per student, so the desk can verify members one by
  // one and print the entire team in a single print job.
  const captainTeams: CaptainTeam[] = [];
  for (const ref of captainTeamRefs) {
    const { data: teamRow } = await db
      .from("teams")
      .select("captain_id")
      .eq("id", ref.teamId)
      .maybeSingle();
    if (!teamRow) continue;
    const captainId = teamRow.captain_id as string;
    const { data: memberRows } = await db
      .from("team_members")
      .select("student_id")
      .eq("team_id", ref.teamId);
    const memberIds = ((memberRows ?? []) as { student_id: string }[])
      .map((m) => m.student_id)
      .filter((id) => id !== captainId);
    const orderedIds = [captainId, ...memberIds];
    const [memberStudentsRes, memberVersRes] = await Promise.all([
      db.from("students").select("*").in("id", orderedIds),
      db
        .from("verifications")
        .select("student_id, status, live_photo_path")
        .in("student_id", orderedIds),
    ]);
    const studentById = new Map(
      (memberStudentsRes.data ?? []).map((x) => [x.id as string, x]),
    );
    const verById = new Map(
      (memberVersRes.data ?? []).map((v) => [v.student_id as string, v]),
    );
    const members: TeamMemberSummary[] = [];
    const printCards: TeamPrintCard[] = [];
    for (const sid of orderedIds) {
      const ms = studentById.get(sid);
      if (!ms) continue;
      const mv = verById.get(sid);
      const isCap = sid === captainId;
      const [pp, lp] = await Promise.all([
        sign("umang-photos", ms.passport_photo_path as string),
        sign("umang-verification", (mv?.live_photo_path as string) ?? null),
      ]);
      members.push({
        enrollmentId: ms.enrollment_id as string,
        fullName: ms.full_name as string,
        status: (mv?.status as string) || "pending",
        hasLivePhoto: Boolean(mv?.live_photo_path),
        isCaptain: isCap,
      });
      printCards.push({
        enrollmentId: ms.enrollment_id as string,
        fullName: ms.full_name as string,
        collegeId: ms.college_id as number,
        rollNumber: ms.roll_number as string,
        registrationNumber: ms.registration_number as string,
        email: ms.email as string,
        mobile: ms.mobile as string,
        status: (mv?.status as string) || "pending",
        gameLine:
          ref.gameName +
          (ref.eventName ? ` — ${ref.eventName}` : "") +
          (isCap ? " (Captain)" : ""),
        teamRegistrationId: ref.teamRegistrationId,
        passportUrl: pp,
        livePhotoUrl: lp,
      });
    }
    captainTeams.push({
      gameName: ref.gameName,
      eventName: ref.eventName,
      teamRegistrationId: ref.teamRegistrationId,
      teamName: ref.teamName,
      members,
      printCards,
    });
  }

  return {
    id: s.id as string,
    enrollmentId: s.enrollment_id as string,
    fullName: s.full_name as string,
    rollNumber: s.roll_number as string,
    registrationNumber: s.registration_number as string,
    email: s.email as string,
    mobile: s.mobile as string,
    collegeId: s.college_id as number,
    entries,
    status: (ver?.status as string) || "pending",
    verifiedAt: (ver?.verified_at as string) ?? null,
    docs: { passport, idCard, slip },
    livePhoto,
    captainTeams,
  };
}

export interface FullListRow {
  enrollmentId: string;
  fullName: string;
  collegeName: string;
  gameName: string;
  eventName: string | null;
  teamRegistrationId: string | null;
  rollNumber: string;
  registrationNumber: string;
  mobile: string;
  email: string;
  status: string;
  photoUrl: string | null;
}

export async function getFullList(): Promise<FullListRow[] | null> {
  const db = createAdminClient();
  if (!db) return null;
  const [regsRes, studentsRes, gamesRes, teamsRes, verRes] = await Promise.all([
    db.from("registrations").select("student_id, game_id, team_id"),
    db.from("students").select("*"),
    db.from("games").select("id, name"),
    db.from("teams").select("id, registration_id, event_name"),
    db.from("verifications").select("student_id, status"),
  ]);
  if (regsRes.error || !regsRes.data) return null;

  const studentById = new Map(
    (studentsRes.data ?? []).map((s) => [s.id as string, s]),
  );
  const gameName = new Map(
    (gamesRes.data ?? []).map((g) => [g.id as string, g.name as string]),
  );
  const teamById = new Map(
    (teamsRes.data ?? []).map((t) => [t.id as string, t]),
  );
  const statusOf = new Map(
    (verRes.data ?? []).map((v) => [v.student_id as string, v.status as string]),
  );
  const collegeName = new Map(COLLEGES.map((c) => [c.id, c.name]));

  const rows: FullListRow[] = [];
  for (const r of regsRes.data) {
    const s = studentById.get(r.student_id as string);
    if (!s) continue;
    const team = r.team_id ? teamById.get(r.team_id as string) : undefined;
    let photoUrl: string | null = null;
    const { data: signed } = await db.storage
      .from("umang-photos")
      .createSignedUrl(s.passport_photo_path as string, 60 * 60);
    photoUrl = signed?.signedUrl ?? null;
    rows.push({
      enrollmentId: s.enrollment_id as string,
      fullName: s.full_name as string,
      collegeName: collegeName.get(s.college_id as number) || "",
      gameName: gameName.get(r.game_id as string) || "",
      eventName: (team?.event_name as string) ?? null,
      teamRegistrationId: (team?.registration_id as string) ?? null,
      rollNumber: s.roll_number as string,
      registrationNumber: s.registration_number as string,
      mobile: s.mobile as string,
      email: s.email as string,
      status: statusOf.get(s.id as string) || "pending",
      photoUrl,
    });
  }
  rows.sort((a, b) =>
    (a.collegeName + a.gameName + a.fullName).localeCompare(
      b.collegeName + b.gameName + b.fullName,
    ),
  );
  return rows;
}
