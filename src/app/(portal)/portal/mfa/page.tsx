import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { A } from "@/components/A";
import { nextStep } from "@/lib/portal/session";
import styles from "../../portal.module.css";
import { signOut } from "../actions";
import { MfaForm } from "./MfaForm";

export const metadata: Metadata = {
  title: "Authenticator code",
  description: "Enter the code from your authenticator app to finish signing in to the Post 237 member portal.",
};

export default async function MfaPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next = "/admin" } = await searchParams;
  const step = await nextStep();
  if (step === null) redirect(next === "/portal/set-password" ? next : "/admin");
  if (step !== "/portal/mfa") redirect(step);
  return (
    <div className={styles.column}>
      <MfaForm next={next} />
      <div className={styles.links}>
        <A href="/portal/mfa/recovery">Use a recovery code instead</A>
        <form action={signOut}>
          <button type="submit" className={styles.plain}>
            Back to sign in
          </button>
        </form>
      </div>
    </div>
  );
}
