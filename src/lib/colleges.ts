// The 6 PARTICIPATING colleges (registration + admin). GEC Bhojpur is the
// HOST — and since 2026-12-06 its students ALSO register through this
// portal for all games (the user reversed his earlier host-only decision).
// `id` matches public.colleges in the Supabase schema migration.
// `code` is the Enrollment ID prefix: BHP-10001, BUX-10001, BKT-10002, ...

export interface College {
  id: number;
  code: string;
  name: string;
  short: string;
  accent: string;
}

export const COLLEGES: College[] = [
  { id: 1, code: "BHP", name: "Government Engineering College, Bhojpur", short: "GEC Bhojpur", accent: "#ca8a04" },
  { id: 2, code: "BUX", name: "Government Engineering College, Buxar", short: "GEC Buxar", accent: "#2563eb" },
  { id: 3, code: "BKT", name: "Bakhtiyarpur College of Engineering", short: "Bakhtiyarpur College of Engineering", accent: "#d97706" },
  { id: 4, code: "KMR", name: "Government Engineering College, Kaimur", short: "GEC Kaimur", accent: "#15803d" },
  { id: 5, code: "SSR", name: "Shershah Engineering College, Sasaram", short: "Shershah Engineering College, Sasaram", accent: "#be185d" },
  { id: 6, code: "CHN", name: "Nalanda College of Engineering, Chandi", short: "Nalanda College of Engineering, Chandi", accent: "#0e7490" },
];

export const collegeById = (id: number) => COLLEGES.find((c) => c.id === id);
export const collegeByCode = (code: string) =>
  COLLEGES.find((c) => c.code === code.toUpperCase());
