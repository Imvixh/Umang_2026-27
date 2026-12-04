// Central place that knows WHICH Supabase env keys exist.
// Only key NAMES are ever reported — values never leave the server / build.

export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  "";
export const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || "";
export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "").toLowerCase();

export function missingPublicKeys(): string[] {
  const missing: string[] = [];
  if (!SUPABASE_URL) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!SUPABASE_PUBLISHABLE_KEY)
    missing.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  return missing;
}

export function missingServerKeys(): string[] {
  const missing: string[] = [];
  if (!SUPABASE_URL) missing.push("SUPABASE_URL (or NEXT_PUBLIC_SUPABASE_URL)");
  if (!SUPABASE_SECRET_KEY) missing.push("SUPABASE_SECRET_KEY");
  return missing;
}

export const publicConfigured = () => missingPublicKeys().length === 0;
export const serverConfigured = () => missingServerKeys().length === 0;
