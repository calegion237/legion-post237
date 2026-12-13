"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { clientIp, isLockedOut, LOCKOUT_MESSAGE, logEvent, resetActions } from "@/lib/portal/audit";
import { origin } from "@/lib/portal/origin";
import { sendMemberPasswordLink } from "@/lib/portal/member-reset";
import { generateRecoveryCodes, hashRecoveryCode, normalizeRecoveryCode } from "@/lib/portal/recovery-codes";
import { nextStep, type Access } from "@/lib/portal/session";
import { loginAddress, normalizeUsername, passwordProblem, SUPER_ADMIN_USERNAME } from "@/lib/portal/usernames";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type FormState = { error?: string; message?: string } | null;

const BAD_LOGIN = "That Member ID or password isn't right.";
const BAD_CODE = "That code isn't right. Check your authenticator app and try again.";
const SAME_REPLY = "If that account can be reset, an email with a link is on its way to the address the Post has on file.";

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

/** Only allow sending people back to these portal pages after a step-up. */
function safeNext(raw: string): string {
  return ["/portal/set-password", "/admin"].includes(raw) ? raw : "/admin";
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const username = normalizeUsername(text(form, "username"));
  const password = text(form, "password");
  const ip = await clientIp();
  if (await isLockedOut(username, ip)) return { error: LOCKOUT_MESSAGE };
  if (!username || !password) {
    await logEvent({ action: "signin.failed", username, ip });
    return { error: BAD_LOGIN };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: loginAddress(username), password });
  if (error || !data.user) {
    await logEvent({ action: "signin.failed", username, ip });
    return { error: BAD_LOGIN };
  }
  const { data: access } = await supabase.rpc("my_access");
  if (!(access as Access | null)?.active) {
    await supabase.auth.signOut();
    await logEvent({ action: "signin.failed", username, ip, details: { reason: "inactive" } });
    return { error: BAD_LOGIN };
  }
  await logEvent({ action: "signin.password_ok", username, actor: data.user.id, ip });
  redirect((await nextStep()) ?? "/admin");
}

export async function requestReset(_: FormState, form: FormData): Promise<FormState> {
  const username = normalizeUsername(text(form, "username"));
  const ip = await clientIp();
  if (!username || (await isLockedOut(username, ip, resetActions))) return { message: SAME_REPLY };
  await logEvent({ action: "reset.requested", username, ip });
  // The link always goes to the address on file for that account; the visitor never chooses where it is sent.
  if (username === SUPER_ADMIN_USERNAME) {
    const supabase = await createClient();
    await supabase.auth.resetPasswordForEmail(loginAddress(username), { redirectTo: `${await origin()}/portal/auth/confirm` });
  } else {
    const base = await origin();
    after(() => sendMemberPasswordLink(username, base, ip));
  }
  return { message: SAME_REPLY };
}

/** The emailed link lands on a page with a button, so mail scanners that open links cannot use up the token. */
export async function confirmRecovery(form: FormData) {
  const tokenHash = text(form, "token_hash");
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
  if (error) redirect("/portal/auth/confirm?expired=1");
  redirect((await nextStep()) === "/portal/mfa" ? "/portal/mfa?next=/portal/set-password" : "/portal/set-password");
}

export async function setPassword(_: FormState, form: FormData): Promise<FormState> {
  const password = text(form, "password");
  if (password !== text(form, "confirm")) return { error: "The two passwords do not match." };
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/portal/sign-in");
  const { data: access } = await supabase.rpc("my_access");
  const problem = passwordProblem(password, (access as Access | null)?.username);
  if (problem) return { error: problem };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (/aal2|authenticator|mfa/i.test(error.message)) redirect("/portal/mfa?next=/portal/set-password");
    return { error: "We could not save that password. Try a different one." };
  }
  await logEvent({ action: "password.set", username: (access as Access | null)?.username ?? null, actor: auth.user.id });
  redirect((await nextStep()) ?? "/admin");
}

async function verifiedTotpFactor(supabase: Awaited<ReturnType<typeof createClient>>) {
  const { data } = await supabase.auth.mfa.listFactors();
  return data?.totp.find((f) => f.status === "verified") ?? null;
}

export async function verifyMfa(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/portal/sign-in");
  const { data: access } = await supabase.rpc("my_access");
  const username = (access as Access | null)?.username ?? null;
  const ip = await clientIp();
  if (await isLockedOut(username, ip)) return { error: LOCKOUT_MESSAGE };
  const factor = await verifiedTotpFactor(supabase);
  if (!factor) redirect("/portal/mfa/setup");
  const code = text(form, "code").replace(/\s/g, "");
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) {
    await logEvent({ action: "mfa.failed", username, actor: auth.user.id, ip });
    return { error: BAD_CODE };
  }
  await logEvent({ action: "signin.mfa_ok", username, actor: auth.user.id, ip });
  redirect(safeNext(text(form, "next")));
}

export type EnrollState = {
  error?: string;
  factorId?: string;
  qr?: string;
  secret?: string;
  recoveryCodes?: string[];
} | null;

/** Step 1 of setup: create an authenticator factor and show its QR code. Leftover unfinished attempts are removed. */
export async function startEnroll(): Promise<EnrollState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/portal/sign-in");
  const { data: factors } = await supabase.auth.mfa.listFactors();
  if (factors?.totp.some((f) => f.status === "verified")) redirect("/portal/mfa");
  for (const f of factors?.all ?? []) if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Post 237 portal" });
  if (error || !data) return { error: "We could not start setup. Please try again." };
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

/** Step 2: confirm the first code, which turns the factor on; then issue one-time recovery codes. */
export async function finishEnroll(prev: EnrollState, form: FormData): Promise<EnrollState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user || !prev?.factorId) redirect("/portal/mfa/setup");
  const code = text(form, "code").replace(/\s/g, "");
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: prev.factorId, code });
  const { data: access } = await supabase.rpc("my_access");
  const username = (access as Access | null)?.username ?? null;
  if (error) {
    await logEvent({ action: "mfa.failed", username, actor: auth.user.id });
    return { ...prev, error: BAD_CODE };
  }
  const codes = generateRecoveryCodes();
  const db = createAdminClient();
  const cleared = await db.from("recovery_codes").delete().eq("auth_user_id", auth.user.id);
  const stored = await db
    .from("recovery_codes")
    .insert(codes.map((c) => ({ auth_user_id: auth.user.id, code_hash: hashRecoveryCode(normalizeRecoveryCode(c)!) })));
  if (cleared.error || stored.error) {
    // Do not show codes that were not saved. Undo the authenticator so setup can be started again cleanly.
    await db.auth.admin.mfa.deleteFactor({ id: prev.factorId, userId: auth.user.id });
    return { error: "We could not save your recovery codes, so setup was cancelled. Please begin again." };
  }
  await logEvent({ action: "mfa.enrolled", username, actor: auth.user.id });
  return { recoveryCodes: codes };
}

/** Lost the phone: a one-time recovery code removes the old authenticator so a new one can be set up. */
export async function submitRecoveryCode(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/portal/sign-in");
  const { data: access } = await supabase.rpc("my_access");
  const username = (access as Access | null)?.username ?? null;
  const ip = await clientIp();
  if (await isLockedOut(username, ip)) return { error: LOCKOUT_MESSAGE };
  const normalized = normalizeRecoveryCode(text(form, "code"));
  const db = createAdminClient();
  const { data: row } = normalized
    ? await db
        .from("recovery_codes")
        .select("id")
        .eq("auth_user_id", auth.user.id)
        .eq("code_hash", hashRecoveryCode(normalized))
        .is("used_at", null)
        .maybeSingle()
    : { data: null };
  if (!row) {
    await logEvent({ action: "recovery.failed", username, actor: auth.user.id, ip });
    return { error: "That recovery code isn't right, or has already been used." };
  }
  // Claim the code in one step so two simultaneous tries cannot both succeed.
  const { data: claimed } = await db
    .from("recovery_codes")
    .update({ used_at: new Date().toISOString() })
    .eq("id", row.id)
    .is("used_at", null)
    .select("id");
  if (!claimed?.length) {
    await logEvent({ action: "recovery.failed", username, actor: auth.user.id, ip });
    return { error: "That recovery code isn't right, or has already been used." };
  }
  const { data: factors } = await db.auth.admin.mfa.listFactors({ userId: auth.user.id });
  for (const f of factors?.factors ?? []) await db.auth.admin.mfa.deleteFactor({ id: f.id, userId: auth.user.id });
  await logEvent({ action: "mfa.recovery_used", username, actor: auth.user.id, ip });
  redirect("/portal/mfa/setup");
}

export async function signOut() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  await supabase.auth.signOut();
  if (auth.user) await logEvent({ action: "signout", actor: auth.user.id });
  redirect("/portal/sign-in");
}
