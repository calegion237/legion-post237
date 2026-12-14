import { roleLabels } from "@/lib/portal/roles";
import { requireAdminSession } from "@/lib/portal/session";
import { signOut } from "../portal/actions";
import styles from "./admin.module.css";
import { NavLinks, type NavItem } from "./NavLinks";

/** The signed-in frame. Every page under /admin requires a verified session; the database re-checks every query. */
export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { access } = await requireAdminSession();
  const items: NavItem[] = [{ href: "/admin", label: "Home" }];
  const can = (p: string) => access.permissions?.includes(p);
  if (can("members.read")) items[0] = { href: "/admin", label: "Dashboard" };
  if (can("members.import")) items.push({ href: "/admin/roster", label: "Roster import" });
  if (can("users.manage")) items.push({ href: "/admin/users", label: "Users and roles" });
  if (can("settings.manage")) items.push({ href: "/admin/settings", label: "Post settings" });
  if (can("audit.read")) items.push({ href: "/admin/audit", label: "Audit log" });
  const roles = access.is_super_admin ? ["Super Admin"] : (access.roles ?? []).map((r) => roleLabels[r] ?? r);
  return (
    <div className={styles.shell}>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <aside className={styles.side}>
        <div>
          <div className={styles.brand}>
            American Legion
            <br />
            Post 237
          </div>
          <div className={styles.brandSub}>Member Portal</div>
        </div>
        <NavLinks items={items} />
        <div className={styles.me}>
          <div className={styles.meName}>{access.display_name ?? access.username}</div>
          <div>{roles.length ? roles.join(", ") : "Member"}</div>
          <div>{access.mfa ? "Authenticator verified" : "Signed in with password"}</div>
          <form action={signOut}>
            <button type="submit" className={styles.signOut}>
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main id="main" tabIndex={-1} className={styles.content}>
        {children}
      </main>
    </div>
  );
}
