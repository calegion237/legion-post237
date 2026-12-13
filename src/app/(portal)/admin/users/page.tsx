import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { assignableRoles, roleLabels } from "@/lib/portal/roles";
import { requireAdminSession } from "@/lib/portal/session";
import styles from "../admin.module.css";
import { ActionForm } from "./ActionForm";
import { AddForm } from "./AddForm";
import { setDisabled, toggleRole } from "./actions";

export const metadata: Metadata = {
  title: "Users and roles",
  description: "Give roster members portal roles and manage who can sign in to the Post 237 member portal.",
};

type PortalUser = {
  auth_user_id: string;
  username: string;
  display_name: string | null;
  is_super_admin: boolean;
  disabled: boolean;
  member_status: string | null;
  roles: string[];
  needs_mfa: boolean;
  mfa_enrolled: boolean;
  last_sign_in: string | null;
};

type Found = { member_id: string; name: string; status: string; has_email: boolean; has_account: boolean; eligible: boolean };

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "Never";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { access, supabase } = await requireAdminSession();
  if (!access.permissions?.includes("users.manage")) redirect("/admin");
  const { q = "" } = await searchParams;
  const { data: users } = await supabase.rpc("list_portal_users");
  const list = (users ?? []) as PortalUser[];
  const { data: found } = q.trim().length >= 2 ? await supabase.rpc("find_members", { p_query: q }) : { data: null };
  const results = (found ?? []) as Found[];

  return (
    <>
      <p className={styles.eyebrow}>Administration</p>
      <h1>Users and roles</h1>
      <p className={styles.lede}>
        Active roster members can sign in with their Member ID. Give a role only to the people who need it. Anyone with
        Portal Admin or Manage Membership must use an authenticator app.
      </p>

      <section className={styles.panel} aria-labelledby="add-h">
        <h2 id="add-h">Add a user</h2>
        <form method="get" className={styles.searchRow}>
          <div className={styles.field}>
            <label htmlFor="q">Search the roster by name or Member ID</label>
            <input id="q" name="q" type="search" defaultValue={q} autoComplete="off" />
          </div>
          <button type="submit" className={styles.button}>
            Search
          </button>
        </form>
        {q.trim().length >= 2 && results.length === 0 ? <p className={styles.note}>No roster member matches that.</p> : null}
        {results.length > 0 ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption>Roster matches (up to 20)</caption>
              <thead>
                <tr>
                  <th scope="col">Person</th>
                  <th scope="col">Status</th>
                  <th scope="col">Account</th>
                </tr>
              </thead>
              <tbody>
                {results.map((m) => (
                  <tr key={m.member_id}>
                    <td>
                      <div>{m.name}</div>
                      <div className={styles.sub}>{m.member_id}</div>
                    </td>
                    <td>{m.status}</td>
                    <td>
                      {m.has_account ? (
                        "Already has an account"
                      ) : m.eligible ? (
                        <AddForm memberId={m.member_id} />
                      ) : (
                        <span className={styles.sub}>
                          Cannot be added: {m.status !== "Active" ? "not an Active member" : "no email on the roster"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <section className={styles.panel} aria-labelledby="users-h">
        <h2 id="users-h">Portal users</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="visually-hidden">Portal users and their roles</caption>
            <thead>
              <tr>
                <th scope="col">Person</th>
                <th scope="col">Username</th>
                <th scope="col">Role</th>
                <th scope="col">Authenticator</th>
                <th scope="col">Last sign-in</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {list.map((u) => {
                const self = u.username === access.username;
                return (
                  <tr key={u.auth_user_id}>
                    <td>
                      <div>{u.display_name ?? u.username}</div>
                      <div className={styles.sub}>
                        {u.is_super_admin ? "Bootstrap administrator" : (u.member_status ?? "Admin-added")}
                      </div>
                    </td>
                    <td>{u.username}</td>
                    <td>
                      {u.is_super_admin ? <span className={`${styles.badge} ${styles.badgeSuper}`}>Super Admin</span> : null}
                      {u.roles.map((r) => (
                        <span key={r} className={styles.badge}>
                          {roleLabels[r] ?? r}
                        </span>
                      ))}
                      {!u.is_super_admin && u.roles.length === 0 ? "Member" : null}
                      {u.disabled ? <span className={`${styles.badge} ${styles.badgeOff}`}>Deactivated</span> : null}
                    </td>
                    <td>{u.needs_mfa ? (u.mfa_enrolled ? "Required, on" : "Required, not set up") : "Not required"}</td>
                    <td>{when(u.last_sign_in)}</td>
                    <td>
                      {u.is_super_admin ? (
                        <span>Protected</span>
                      ) : self ? (
                        <span className={styles.sub}>This is you</span>
                      ) : (
                        <div className={styles.actions}>
                          {assignableRoles.map((r) => {
                            const has = u.roles.includes(r.key);
                            return (
                              <ActionForm
                                key={r.key}
                                action={toggleRole}
                                fields={{ userId: u.auth_user_id, role: r.key, grant: String(!has) }}
                                label={`${has ? "Remove" : "Give"} ${r.label}`}
                              />
                            );
                          })}
                          <ActionForm
                            action={setDisabled}
                            fields={{ userId: u.auth_user_id, disable: String(!u.disabled) }}
                            label={u.disabled ? "Reactivate" : "Deactivate"}
                            danger={!u.disabled}
                          />
                        </div>
                      )}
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
