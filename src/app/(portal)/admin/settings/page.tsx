import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdminSession } from "@/lib/portal/session";
import styles from "../admin.module.css";
import { SettingsForm, type Settings } from "./SettingsForm";

export const metadata: Metadata = {
  title: "Post settings",
  description: "The Post's name, address, contact details and yearly membership goal.",
};

export default async function SettingsPage() {
  const { access, supabase } = await requireAdminSession();
  if (!access.permissions?.includes("settings.manage")) redirect("/admin");
  const { data } = await supabase.rpc("get_post_settings");
  if (!data) redirect("/admin");
  return (
    <>
      <p className={styles.eyebrow}>Administration</p>
      <h1>Post settings</h1>
      <p className={styles.lede}>Facts about the Post that rarely change. Changes are recorded in the audit log.</p>
      <SettingsForm s={data as Settings} />
    </>
  );
}
