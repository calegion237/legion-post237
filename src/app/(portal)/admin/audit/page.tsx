import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/portal/session";
import styles from "../admin.module.css";

export const metadata: Metadata = {
  title: "Audit log",
  description: "A record of sign-ins, role changes, imports and views of member information.",
};

type Row = { id: number; at: string; actor_username: string | null; action: string; target_type: string | null; target_id: string | null; details: Record<string, unknown> };

const actions: Record<string, string> = {
  "signin.password_ok": "Signed in (password)",
  "signin.mfa_ok": "Passed authenticator check",
  "signin.failed": "Failed sign-in",
  "mfa.failed": "Wrong authenticator code",
  "mfa.enrolled": "Set up authenticator",
  "mfa.recovery_used": "Used a recovery code",
  "recovery.failed": "Wrong recovery code",
  "password.set": "Set a password",
  "reset.requested": "Asked for a password link",
  "reset.sent": "Password link emailed",
  "reset.skipped": "Password link not sent",
  "role.assigned": "Role given",
  "role.removed": "Role removed",
  "user.created": "Account created",
  "user.added": "User added by an admin",
  "user.disabled": "User deactivated",
  "user.enabled": "User reactivated",
  "member.viewed": "Viewed a member record",
  "members.searched": "Searched the roster",
  "roster.imported": "Imported the roster",
  "settings.updated": "Changed the Post settings",
  "dashboard.viewed": "Opened the membership dashboard",
  signout: "Signed out",
};

export default async function AuditPage() {
  const { access, supabase } = await requireAdminSession();
  if (!access.permissions?.includes("audit.read")) redirect("/admin");
  const { data } = await supabase.from("audit_log").select("id, at, actor_username, action, target_type, target_id, details").order("id", { ascending: false }).limit(200);
  const rows = (data ?? []) as Row[];
  return (
    <>
      <p className={styles.eyebrow}>Administration</p>
      <h1>Audit log</h1>
      <p className={styles.lede}>The 200 most recent events. The log cannot be edited or deleted. It holds no passwords or codes.</p>
      <section className={styles.panel}>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="visually-hidden">Recent portal events</caption>
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Who</th>
                <th scope="col">What</th>
                <th scope="col">About</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const { ip, ...rest } = r.details ?? {};
                const extra = Object.entries(rest).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`).join(", ");
                return (
                  <tr key={r.id}>
                    <td>{new Date(r.at).toLocaleString("en-US", { dateStyle: "short", timeStyle: "medium" })}</td>
                    <td>{r.actor_username ?? "(not signed in)"}</td>
                    <td>{actions[r.action] ?? r.action}</td>
                    <td>
                      <div>{r.target_type === "login" || !r.target_id ? "" : `${r.target_type}: ${r.target_id}`}</div>
                      {r.target_type === "login" && r.target_id ? <div>{r.target_id}</div> : null}
                      <div className={styles.sub}>{[extra, ip ? `from ${String(ip)}` : ""].filter(Boolean).join(" · ")}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
