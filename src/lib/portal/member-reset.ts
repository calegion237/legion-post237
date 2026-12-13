import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { logEvent } from "./audit";
import { passwordLinkEmail, sendMail } from "./mail";
import { loginAddress } from "./usernames";

/**
 * Emails a set-password link to the address on a member's roster record. Runs after the visitor has already been given
 * the same reply as for any other ID, so nothing on screen (or in how long it takes) shows whether the ID exists.
 * Only an Active, non-archived member with an email on file gets a link; everyone else is logged and ignored.
 */
export async function sendMemberPasswordLink(username: string, base: string, ip: string) {
  const db = createAdminClient();
  const { data: m } = await db
    .from("members")
    .select("member_id, email, status, archived_at")
    .in("member_id", [username, username.toUpperCase()])
    .maybeSingle();
  if (!m || m.status !== "Active" || m.archived_at || !m.email) {
    await logEvent({ action: "reset.skipped", username, ip });
    return;
  }
  const login = loginAddress(username);
  // The account is created on first request. The database refuses it unless the member is Active with an email.
  const created = await db.auth.admin.createUser({ email: login, email_confirm: true, password: crypto.randomUUID() + crypto.randomUUID() });
  if (created.error && !/already|registered|exists/i.test(created.error.message)) {
    console.error("member account create failed", created.error.status);
    return;
  }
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
