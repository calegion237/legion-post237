import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import styles from "../../portal.module.css";
import { SetPasswordForm } from "./SetPasswordForm";

export const metadata: Metadata = {
  title: "Choose a password",
  description: "Choose a new password for the Post 237 member portal.",
};

export default async function SetPasswordPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/portal/sign-in");
  return (
    <div className={styles.column}>
      <SetPasswordForm />
    </div>
  );
}
