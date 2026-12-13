import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { A } from "@/components/A";
import { nextStep } from "@/lib/portal/session";
import styles from "../../../portal.module.css";
import { RecoveryForm } from "./RecoveryForm";

export const metadata: Metadata = {
  title: "Use a recovery code",
  description: "Sign in to the Post 237 member portal with a one-time recovery code if you lost your authenticator.",
};

export default async function RecoveryPage() {
  const step = await nextStep();
  if (step === null) redirect("/admin");
  if (step === "/portal/sign-in") redirect(step);
  return (
    <div className={styles.column}>
      <RecoveryForm />
      <div className={styles.links}>
        <A href="/portal/mfa">Back to the authenticator code</A>
      </div>
    </div>
  );
}
