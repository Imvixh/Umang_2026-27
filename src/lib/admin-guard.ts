import "server-only";
import { createClient } from "./supabase/server";
import { ADMIN_EMAIL, serverConfigured } from "./config";

/**
 * Verifies the current request belongs to the signed-in admin.
 * Rules: a Supabase session must exist; when ADMIN_EMAIL is set in the
 * environment, the session email must match it; when the account has a
 * verified TOTP factor, the session must be at MFA level aal2.
 * Returns the admin's email or null.
 */
export async function getAdminEmail(): Promise<string | null> {
  if (!serverConfigured()) return null;
  const supabase = await createClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) return null;
  if (ADMIN_EMAIL && user.email.toLowerCase() !== ADMIN_EMAIL) return null;

  const { data: aal } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal && aal.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
    return null; // TOTP enrolled but this session has not completed MFA
  }
  return user.email;
}
