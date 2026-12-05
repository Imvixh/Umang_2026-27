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

export const DISCLAIMER_TEXT =
  "Everything mentioned here, including the rule book and all other details, is subject to change. Rules or details may change according to the situation or at the time of the game, and the decision of the organisers at the time of the game will be final.";
