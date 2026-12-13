import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/portal/session";
import styles from "../portal.module.css";
import { signOut } from "../portal/actions";

export const metadata: Metadata = {
  title: "Portal home",
  description: "The Post 237 member portal home for signed-in members.",
};

export default async function AdminHome() {
  const { access } = await requireAdminSession();
  return (
    <div className={`${styles.column} ${styles.wide}`}>
      <div className={styles.card}>
        <div className={styles.who}>
          <div>
            <p className={styles.eyebrow}>Signed in</p>
            <h1>Welcome{access.display_name ? `, ${access.display_name}` : ""}</h1>
          </div>
          <form action={signOut}>
            <button type="submit" className={styles.button}>
              Sign out
            </button>
          </form>
        </div>
        <p className={styles.lede}>
          The portal is being built in stages. Sign-in and the authenticator check are in place; the tools for running the Post
          will appear here as they are finished.
        </p>
      </div>
    </div>
  );
}
