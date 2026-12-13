import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { logEvent } from "./audit";
import { passwordLinkEmail, sendMail } from "./mail";
import { loginAddress } from "./usernames";

/** Creates the hidden-address account if it does not exist yet. The database refuses it unless the member is allowed. */
export async function ensureAccount(login: string): Promise<boolean> {
  const created = await createAdminClient().auth.admin.createUser({
    email: login,
    email_confirm: true,
    password: crypto.randomUUID() + crypto.randomUUID(),
  });
  if (created.error && !/already|registered|exists/i.test(created.error.message)) {
    console.error("member account create failed", created.error.status);
    return false;
  }
  return true;
}

/**
 * Emails a set-password link to the address on a member's roster record. Runs after the visitor has already been given
 * the same reply as for any other ID, so nothing on screen (or in how long it takes) shows whether the ID exists.
 * Only an Active, non-archived member with an email on file gets a link; everyone else is logged and ignored.
 */
export async function sendMemberPasswordLink(username: string, base: string, ip: string) {
  const db = createAdminClient();
  // Roster IDs keep their leading zeros and the typed username does not; the database compares them the same way.
  const { data: rows } = await db.rpc("member_for_username", { p_username: username });
  const m = (rows as { member_id: string; email: string | null; status: string; archived_at: string | null }[] | null)?.[0];
  if (!m || m.status !== "Active" || m.archived_at || !m.email) {
    await logEvent({ action: "reset.skipped", username, ip });
    return;
  }
  const login = loginAddress(username);
  if (!(await ensureAccount(login))) return;
  // generateLink does not send anything; the hidden login address must never receive mail.
  const { data: link, error } = await db.auth.admin.generateLink({ type: "recovery", email: login });
  const hash = link?.properties?.hashed_token;
  if (error || !hash) {
    console.error("member link failed", error?.status);
    return;
  }
  const url = `${base}/portal/auth/confirm?token_hash=${encodeURIComponent(hash)}&type=recovery`;
  const { subject, text, html } = passwordLinkEmail(url);
  const sent = await sendMail(m.email, subject, text, html);
  await logEvent({ action: sent ? "reset.sent" : "reset.send_failed", username, ip });
}
