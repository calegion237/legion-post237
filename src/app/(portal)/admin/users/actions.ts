"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { clientIp, logEvent } from "@/lib/portal/audit";
import { ensureAccount, sendMemberPasswordLink } from "@/lib/portal/member-reset";
import { origin } from "@/lib/portal/origin";
import { assignableRoles } from "@/lib/portal/roles";
import type { Access } from "@/lib/portal/session";
import { loginAddress, normalizeUsername } from "@/lib/portal/usernames";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; message?: string } | null;

const text = (form: FormData, name: string) => String(form.get(name) ?? "");
const isRole = (r: string) => assignableRoles.some((x) => x.key === r);
const DENIED = "You are not allowed to do that.";

/** Who is asking, and may they manage users? The database re-checks everything below; this gives clear messages. */
async function guard() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data } = await supabase.rpc("my_access");
  const access = data as Access | null;
  if (!auth.user || !access?.active || !access.permissions?.includes("users.manage")) return null;
  return { supabase, uid: auth.user.id, access };
}

export async function addUser(_: ActionState, form: FormData): Promise<ActionState> {
  const g = await guard();
  if (!g) return { error: DENIED };
  const username = normalizeUsername(text(form, "memberId"));
  const role = text(form, "role");
  if (!username) return { error: "That Member ID is not valid." };
  if (role && !isRole(role)) return { error: "Choose Portal Admin, Manage Membership or no role." };
  // The database refuses an account unless the member is Active with an email on file.
  if (!(await ensureAccount(loginAddress(username)))) {
    return { error: "That member cannot be given an account. They must be Active with an email on the roster." };
  }
  const { data: row } = await g.supabase.from("portal_users").select("auth_user_id").eq("username", username).maybeSingle();
  if (!row) return { error: "The account was created but could not be found. Refresh the page." };
  await logEvent({ action: "user.added", username: g.access.username, actor: g.uid, targetType: "user", targetId: row.auth_user_id });
  let roleFailed = false;
  if (role) {
    const { error } = await g.supabase.from("user_roles").insert({ auth_user_id: row.auth_user_id, role_key: role });
    roleFailed = !!error && error.code !== "23505";
  }
  const base = await origin();
  const ip = await clientIp();
  after(() => sendMemberPasswordLink(username, base, ip)); // emails them their set-password link
  revalidatePath("/admin/users");
  return roleFailed
    ? { error: "The account was added and a link is on its way, but the role could not be given. Try the role again from the list." }
    : { message: "Added. We are emailing them a link to set their password." };
}

export async function toggleRole(_: ActionState, form: FormData): Promise<ActionState> {
  const g = await guard();
  if (!g) return { error: DENIED };
  const userId = text(form, "userId");
  const role = text(form, "role");
  if (!isRole(role)) return { error: DENIED };
  if (userId === g.uid) return { error: "You cannot change your own role." };
  const grant = text(form, "grant") === "true";
  const { error, data } = grant
    ? await g.supabase.from("user_roles").insert({ auth_user_id: userId, role_key: role }).select()
    : await g.supabase.from("user_roles").delete().eq("auth_user_id", userId).eq("role_key", role).select();
  if (error && error.code !== "23505") return { error: DENIED };
  if (!error && !data?.length) return { error: DENIED };
  revalidatePath("/admin/users");
  return { message: grant ? "Role given." : "Role removed." };
}

export async function setDisabled(_: ActionState, form: FormData): Promise<ActionState> {
  const g = await guard();
  if (!g) return { error: DENIED };
  const userId = text(form, "userId");
  if (userId === g.uid) return { error: "You cannot deactivate your own account." };
  const disable = text(form, "disable") === "true";
  const { data, error } = await g.supabase
    .from("portal_users")
    .update({ disabled_at: disable ? new Date().toISOString() : null })
    .eq("auth_user_id", userId)
    .select();
  if (error || !data?.length) return { error: DENIED };
  revalidatePath("/admin/users");
  return { message: disable ? "Deactivated. They are signed out of the portal now." : "Reactivated." };
}
