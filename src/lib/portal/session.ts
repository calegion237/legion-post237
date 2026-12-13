import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Access = {
  username?: string;
  display_name?: string | null;
  is_super_admin?: boolean;
  active: boolean;
  mfa?: boolean;
  roles?: string[];
  permissions?: string[];
};

/** Where must this person go next to finish signing in? Null means fully signed in (password and authenticator). */
export async function nextStep(): Promise<string | null> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return "/portal/sign-in";
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel === "aal2") return null;
  if (aal?.nextLevel === "aal2") return "/portal/mfa";
  return "/portal/mfa/setup";
}

/**
 * Guard for every admin page. Requires a signed-in, still-allowed account whose session has passed the authenticator
 * check. The database re-checks all of this on every query; this keeps people off the pages.
 */
export async function requireAdminSession() {
  const step = await nextStep();
  if (step) redirect(step);
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_access");
  const access = (data ?? { active: false }) as Access;
  if (!access.active) {
    await supabase.auth.signOut();
    redirect("/portal/sign-in");
  }
  return { access, supabase };
}
