import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_SECRET_KEY, SUPABASE_URL } from "../config";

/**
 * Privileged server-only client (secret key). Bypasses RLS — used ONLY in
 * API route handlers after validation (public registration writes) and after
 * an admin session check (admin reads/writes). Never exposed to the browser.
 * Returns null when SUPABASE_SECRET_KEY is not filled in .env.local.
 */
export function createAdminClient() {
  if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) return null;
  return createSupabaseClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
