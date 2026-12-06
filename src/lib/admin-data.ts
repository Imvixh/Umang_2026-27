import "server-only";
import { createAdminClient } from "./supabase/admin";
import { COLLEGES } from "./colleges";
import { GAMES, suppressesCaptainLabel } from "@/data/content";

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
    // Only the columns the list renders (the row used to carry every
    // column, including the three storage paths, for every student).
    .select(
      "id, enrollment_id, full_name, roll_number, registration_number, email, mobile, college_id, created_at",
    )
    .eq("college_id", collegeId)
    .order("created_at", { ascending: true });
  if (error || !data) return null;
  return attachGamesAndStatus(db, data);
}

/**
 * Signs many storage paths with the batch API — ONE storage request
 * per chunk of 100 instead of one HTTP request per path (the old
 * single-path createSignedUrl was being awaited in loops: a cricket
 * captain's page fired ~30 sequential signing requests, and the full
 * list one per row). Returns a path → signed URL map; a path that
 * fails to sign is simply absent from the map.
 */
async function signMany(
  db: Db,
  bucket: string,
  paths: (string | null | undefined)[],
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const unique = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  for (let i = 0; i < unique.length; i += 100) {
    const chunk = unique.slice(i, i + 100);
    const { data, error } = await db.storage
      .from(bucket)
      .createSignedUrls(chunk, 60 * 60);
    if (error || !data) {
      for (const p of chunk) {
        const { data: one } = await db.storage
          .from(bucket)
          .createSignedUrl(p, 60 * 60);
        if (one?.signedUrl) out.set(p, one.signedUrl);
      }
      continue;
    }
    for (const item of data) {
      if (item.path && item.signedUrl) out.set(item.path, item.signedUrl);
    }
  }
  return out;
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

/** A team this student captains — member list + printable cards.
 *  For event games (Athletics + Culture & Arts) the "team" is the
 *  event entry group and its primary record is Participant 1, not a
 *  captain; the same holds for the pair games (Chess + Table
 *  Tennis), where the group is a player entry and Player 1 is the
 *  primary record — gameSlug lets the desk suppress the captain
 *  label for all of these (see suppressesCaptainLabel). */
export interface CaptainTeam {
  gameName: string;
  gameSlug: string;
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

  // All teams referenced by this student's registrations, in ONE
  // query (this used to be one awaited query per registration).
  const regs = regsRes.data ?? [];
  const teamIds = [
    ...new Set(
      regs.map((r) => r.team_id as string | null).filter(Boolean) as string[],
    ),
  ];
  const { data: teamRows } = teamIds.length
    ? await db.from("teams").select("*").in("id", teamIds)
    : { data: [] as Record<string, unknown>[] };
  const teamById = new Map(
    (teamRows ?? []).map((t) => [t.id as string, t]),
  );

  const entries: StudentDetail["entries"] = [];
  const captainTeamRefs: {
    teamId: string;
    gameName: string;
    gameSlug: string;
    eventName: string | null;
    teamRegistrationId: string | null;
    teamName: string | null;
  }[] = [];
  for (const r of regs) {
    let teamRegistrationId: string | null = null;
    let teamName: string | null = null;
    let eventName: string | null = null;
    let isCaptain = false;
    const g = gameById.get(r.game_id as string);
    const team = r.team_id ? teamById.get(r.team_id as string) : undefined;
    if (team) {
      teamRegistrationId = team.registration_id as string;
      teamName = team.team_name as string;
      eventName = (team.event_name as string) ?? null;
      isCaptain = team.captain_id === s.id;
      if (isCaptain) {
        captainTeamRefs.push({
          teamId: r.team_id as string,
          gameName: g?.name || "",
          gameSlug: g?.slug || "",
          eventName,
          teamRegistrationId,
          teamName,
        });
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

  // Teams this student captains (user rule, 2026-12-06): the captain's
  // detail page also carries his whole team for that game — member list
  // (name, Enrollment ID, verified status, live-photo presence) plus a
  // printable ID card per student, so the desk can verify members one by
  // one and print the entire team in a single print job. Every team's
  // roster is fetched in parallel; all photo/document signing happens
  // afterwards in three batch calls (one per bucket).
  const teamData = await Promise.all(
    captainTeamRefs.map(async (ref) => {
      const teamRow = teamById.get(ref.teamId);
      if (!teamRow) return null;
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
      return {
        ref,
        captainId,
        orderedIds,
        students: memberStudentsRes.data ?? [],
        vers: memberVersRes.data ?? [],
      };
    }),
  );

  const ver = verRes.data;
  const allMemberStudents = teamData.flatMap((t) => t?.students ?? []);
  const allMemberVers = teamData.flatMap((t) => t?.vers ?? []);
  const [photoUrls, docUrls, verUrls] = await Promise.all([
    signMany(db, "umang-photos", [
      s.passport_photo_path as string,
      ...allMemberStudents.map((m) => m.passport_photo_path as string),
    ]),
    signMany(db, "umang-documents", [
      s.id_card_path as string,
      s.slip_path as string,
    ]),
    signMany(db, "umang-verification", [
      (ver?.live_photo_path as string) ?? null,
      ...allMemberVers.map((v) => v.live_photo_path as string | null),
    ]),
  ]);
  const signed = (map: Map<string, string>, path: string | null | undefined) =>
    path ? (map.get(path) ?? null) : null;

  const captainTeams: CaptainTeam[] = [];
  for (const t of teamData) {
    if (!t) continue;
    const { ref, captainId, orderedIds } = t;
    const studentById = new Map(t.students.map((x) => [x.id as string, x]));
    const verById = new Map(t.vers.map((v) => [v.student_id as string, v]));
    const members: TeamMemberSummary[] = [];
    const printCards: TeamPrintCard[] = [];
    for (const sid of orderedIds) {
      const ms = studentById.get(sid);
      if (!ms) continue;
      const mv = verById.get(sid);
      const isCap = sid === captainId;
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
          (isCap && !suppressesCaptainLabel(ref.gameSlug) ? " (Captain)" : ""),
        teamRegistrationId: ref.teamRegistrationId,
        passportUrl: signed(photoUrls, ms.passport_photo_path as string),
        livePhotoUrl: signed(
          verUrls,
          (mv?.live_photo_path as string) ?? null,
        ),
      });
    }
    captainTeams.push({
      gameName: ref.gameName,
      gameSlug: ref.gameSlug,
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
    docs: {
      passport: signed(photoUrls, s.passport_photo_path as string),
      idCard: signed(docUrls, s.id_card_path as string),
      slip: signed(docUrls, s.slip_path as string),
    },
    livePhoto: signed(verUrls, (ver?.live_photo_path as string) ?? null),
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

  // Every passport photo signed in batch calls (this used to await one
  // signing request per registration row — hundreds of sequential
  // storage calls on a full list).
  const photoUrls = await signMany(
    db,
    "umang-photos",
    (studentsRes.data ?? []).map((s) => s.passport_photo_path as string),
  );

  const rows: FullListRow[] = [];
  for (const r of regsRes.data) {
    const s = studentById.get(r.student_id as string);
    if (!s) continue;
    const team = r.team_id ? teamById.get(r.team_id as string) : undefined;
    const photoUrl =
      photoUrls.get(s.passport_photo_path as string) ?? null;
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
