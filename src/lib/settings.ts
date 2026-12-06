import "server-only";
import { createAdminClient } from "./supabase/admin";

/**
 * Site settings (site_settings table, migration 20261206000008).
 *
 * Registration open/close is FAIL-OPEN by design: if the settings table
 * or row is missing, or the database cannot be read, registration stays
 * OPEN — the portal must never lock students out because of a settings
 * problem. The admin toggle only takes effect once the migration has
 * been run and the row exists.
 */
export async function getRegistrationOpen(): Promise<boolean> {
  const db = createAdminClient();
  if (!db) return true;
  const { data, error } = await db
    .from("site_settings")
    .select("value")
    .eq("key", "registration_open")
    .maybeSingle();
  if (error || !data) return true;
  return data.value !== "false";
}

/**
 * Reads the raw setting for the admin dashboard: true/false when the row
 * exists, null when it cannot be read (migration not run yet) so the
 * dashboard can say the switch is not set up instead of guessing.
 */
export async function getRegistrationOpenState(): Promise<boolean | null> {
  const db = createAdminClient();
  if (!db) return null;
  const { data, error } = await db
    .from("site_settings")
    .select("value")
    .eq("key", "registration_open")
    .maybeSingle();
  if (error || !data) return null;
  return data.value !== "false";
}

/** Sets the switch. Returns an error message, or null on success. */
export async function setRegistrationOpen(open: boolean): Promise<string | null> {
  const db = createAdminClient();
  if (!db) return "Server not configured.";
  const { error } = await db.from("site_settings").upsert(
    {
      key: "registration_open",
      value: open ? "true" : "false",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );
  return error ? error.message : null;
}
