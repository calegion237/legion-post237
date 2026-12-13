import type { Metadata } from "next";
import { requireAdminSession } from "@/lib/portal/session";
import styles from "./admin.module.css";
import { Dashboard, type Summary } from "./Dashboard";

export const metadata: Metadata = {
  title: "Portal home",
  description: "The Post 237 member portal home for signed-in members.",
};

export default async function AdminHome() {
  const { access, supabase } = await requireAdminSession();
  if (access.permissions?.includes("members.read")) {
    const { data } = await supabase.rpc("membership_summary");
    if (data) return <Dashboard s={data as Summary} canImport={!!access.permissions.includes("members.import")} />;
  }
  return (
    <>
      <p className={styles.eyebrow}>Signed in</p>
      <h1>Welcome{access.display_name ? `, ${access.display_name}` : ""}</h1>
      <p className={styles.lede}>
        The portal is being built in stages. The tools for running the Post will appear in the menu as they are finished.
      </p>
    </>
  );
}
