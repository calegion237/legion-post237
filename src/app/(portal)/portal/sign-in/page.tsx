import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { A } from "@/components/A";
import { nextStep } from "@/lib/portal/session";
import styles from "../../portal.module.css";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to the Post 237 member portal with your Member ID and password.",
};

export default async function SignInPage() {
  if ((await nextStep()) === null) redirect("/admin");
  return (
    <div className={styles.column}>
      <SignInForm />
      <div className={styles.links}>
        <A href="/portal/forgot">Forgot your password, or first time here?</A>
      </div>
      <div className={styles.note}>
        <div className={styles.noteTitle}>No email on your roster record?</div>
        <div>
          We send your password link to the email the Post has on file. If it is missing or out of date, ask the Adjutant to
          update it and you will be able to set up your account.
        </div>
      </div>
    </div>
  );
}
