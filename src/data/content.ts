import content from "./content.json";

export interface GameContent {
  no: string;
  cat: string;
  name: string;
  img: string;
  desc: string;
  meta: string[];
  about: string;
  points: string[];
}

export interface GameExtra {
  slug: string;
  ground: string;
  venue: string;
  groundDesc: string;
  gallery: string[];
  regType: "team" | "individual" | "group" | "event";
  limit?: number; // members a captain/lead can ADD (captain not counted)
  rulebook?: string; // public path of the official rule book PDF, when provided
  rulebookLabel?: string; // custom title for the rule book box, when the PDF covers more than rules alone (e.g. rules + fixtures in one document)
  fixture?: string; // public path of the official match-fixtures PDF, when provided
  heroImg?: string; // game-page hero background, when different from img
  coordinator?: GameCoordinator; // a single main coordinator
  coordinators?: GameCoordinator[]; // two or more coordinators, shown together in one row
}

export interface GameCoordinator {
  name: string;
  tag?: string; // e.g. "Boys" / "Girls" when a game has both
  branch?: string;
  phone?: string;
  email?: string;
  photo?: string;
  pos?: string; // object-position that centres the face in the round photo
}

export interface Game extends GameContent, GameExtra {}

const SLUGS = [
  "cricket",
  "kabaddi",
  "badminton",
  "volleyball",
  "athletics",
  "carrom",
  "chess",
  "table-tennis",
  "culture-arts",
];

export const GAMES: Game[] = (content.games as GameContent[]).map((g, i) => ({
  ...g,
  ...(content.gpExtra[i] as GameExtra),
  slug: SLUGS[i],
}));

export const gameBySlug = (slug: string) => GAMES.find((g) => g.slug === slug);

export interface TeamMember {
  name: string;
  photo: string;
  role?: string;
  pos?: string; // object-position that centres the face in the round photo
}

export const TEAM: TeamMember[] = (content.team ?? []) as TeamMember[];

export const SHOWCASE_COLLEGES = content.colleges as {
  name: string;
  img: string;
  addr: string;
  host?: boolean;
}[];

export const CULTURE_EVENTS = [
  "Singing",
  "Dumb Charades",
  "Debate",
  "Group Debate",
  "Story Writing (Hindi)",
  "Story Writing (English)",
  "Essay Writing (Hindi)",
  "Essay Writing (English)",
  "Painting",
  "Poster Making",
  "Extempore",
  "Quiz",
  "Others",
];

// Culture & Arts seat limits: maximum participants PER COLLEGE in each
// event (organiser's rule, user-confirmed 2026-12-06 — 28 per college
// across the 12 limited events). Keys must match the CULTURE_EVENTS
// option strings exactly. "Others" is intentionally absent = no limit.
// Enforced server-side in src/app/api/register/route.ts.
export const CULTURE_EVENT_LIMITS: Record<string, number> = {
  Singing: 2,
  "Dumb Charades": 4,
  Debate: 2,
  "Group Debate": 2,
  "Story Writing (Hindi)": 2,
  "Story Writing (English)": 2,
  "Essay Writing (Hindi)": 2,
  "Essay Writing (English)": 2,
  Painting: 2,
  "Poster Making": 2,
  Extempore: 2,
  Quiz: 4,
};

export const ATHLETICS_EVENTS = [
  "Relay 4×100 m",
  "Relay 4×400 m",
  "Sprint 100 m",
  "Sprint 200 m",
  "Sprint 400 m",
  "Long Jump",
  "High Jump",
  "Javelin",
  "Shot Put",
  "Discus Throw",
];

// Athletics seat limits: maximum participants PER COLLEGE in each
// event (organiser's rule, user-confirmed 2026-12-06 — the two relays
// take 4, every other event takes 2). Keys must match the
// ATHLETICS_EVENTS option strings exactly. Enforced server-side in
// src/app/api/register/route.ts, same as the Culture limits.
export const ATHLETICS_EVENT_LIMITS: Record<string, number> = {
  "Relay 4×100 m": 4,
  "Relay 4×400 m": 4,
  "Sprint 100 m": 2,
  "Sprint 200 m": 2,
  "Sprint 400 m": 2,
  "Long Jump": 2,
  "High Jump": 2,
  Javelin: 2,
  "Shot Put": 2,
  "Discus Throw": 2,
};

// Event-first games (Athletics + Culture & Arts): the registration
// form opens with a "Select Event" dropdown and then shows exactly
// as many participant forms as the event's per-college limit (the
// Culture "Others" event has no limit — the form starts with one
// participant and an Add Participant button). Keyed by game slug.
export interface GameEventConfig {
  events: string[];
  limits: Record<string, number>;
}

export const GAME_EVENT_CONFIG: Record<string, GameEventConfig> = {
  athletics: { events: ATHLETICS_EVENTS, limits: ATHLETICS_EVENT_LIMITS },
  "culture-arts": { events: CULTURE_EVENTS, limits: CULTURE_EVENT_LIMITS },
};

export const eventConfigFor = (slug: string): GameEventConfig | undefined =>
  GAME_EVENT_CONFIG[slug];

export const isEventGameSlug = (slug: string): boolean =>
  slug in GAME_EVENT_CONFIG;

// Pair-entry games (Chess + Table Tennis — user fix, 2026-12-06):
// both forms originally opened only ONE person's form, but these
// games are entered by more than one player. The forms keep the
// individual layout (Player 1) plus OPTIONAL extra players via
// "Add Member" in the same submission — Chess takes at most 2
// people (Player 1 + 1), Table Tennis at most 4 (Player 1 + 3).
// There is NO captain in these games: a multi-player submission is
// stored with the teams + team_members tables (Player 1 as the
// primary record), and every label (form, email, admin) treats it
// like the event games' group entries — never "Captain".
// Keyed by game slug; the value is the MAXIMUM people per submission
// (Player 1 included).
export const PAIR_GAME_LIMITS: Record<string, number> = {
  chess: 2,
  "table-tennis": 4,
};

export const isPairGameSlug = (slug: string): boolean =>
  slug in PAIR_GAME_LIMITS;

export const pairGameLimit = (slug: string): number | undefined =>
  PAIR_GAME_LIMITS[slug];

// Games whose stored group record has no captain at all — the event
// games (Participant 1 is the primary record) and the pair games
// (Player 1 is the primary record). Admin labels suppress the
// "(Captain)" wording for these slugs.
export const suppressesCaptainLabel = (slug: string): boolean =>
  isEventGameSlug(slug) || isPairGameSlug(slug);

export const DISCLAIMER_TEXT =
  "Everything mentioned here, including the rule book and all other details, is subject to change. Rules or details may change according to the situation or at the time of the game, and the decision of the organisers at the time of the game will be final.";
