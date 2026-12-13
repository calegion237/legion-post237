import "server-only";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

const WINDOW_MINUTES = 15;
const MAX_FAILURES_PER_USERNAME = 5;
const MAX_FAILURES_PER_IP = 30;
export const failureActions = ["signin.failed", "mfa.failed", "recovery.failed"];
export const resetActions = ["reset.requested"];

export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

type Event = { action: string; targetType?: string; targetId?: string; username?: string | null; actor?: string | null; ip?: string; details?: object };

/** Writes to the audit log with the server key. Never put passwords, codes or tokens in `details`. */
export async function logEvent(e: Event) {
  const ip = e.ip ?? (await clientIp());
  const { error } = await createAdminClient()
    .from("audit_log")
    .insert({
      action: e.action,
      actor: e.actor ?? null,
      actor_username: e.username ?? null,
      target_type: e.targetType ?? "login",
      target_id: e.targetId ?? e.username ?? "invalid",
      details: { ip, ...e.details },
    });
  if (error) console.error("audit log write failed", error.code);
}

/** Too many recent failures for this username or from this address? Counted from the audit log. */
export async function isLockedOut(username: string | null, ip: string, actions = failureActions): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
  const db = createAdminClient();
  const base = () => db.from("audit_log").select("id", { count: "exact", head: true }).in("action", actions).gte("at", since);
  const [byIp, byUser] = await Promise.all([
    base().eq("details->>ip", ip),
    username ? base().eq("target_id", username) : Promise.resolve({ count: 0 }),
  ]);
  return (byIp.count ?? 0) >= MAX_FAILURES_PER_IP || (byUser.count ?? 0) >= MAX_FAILURES_PER_USERNAME;
}

export const LOCKOUT_MESSAGE = `Too many attempts. Please wait ${WINDOW_MINUTES} minutes and try again.`;
