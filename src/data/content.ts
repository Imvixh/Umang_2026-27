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
  regType: "team" | "individual" | "group";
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

export const DISCLAIMER_TEXT =
  "Everything mentioned here, including the rule book and all other details, is subject to change. Rules or details may change according to the situation or at the time of the game, and the decision of the organisers at the time of the game will be final.";
