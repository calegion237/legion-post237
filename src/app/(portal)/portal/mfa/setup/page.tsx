import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { nextStep } from "@/lib/portal/session";
import styles from "../../../portal.module.css";
import { SetupFlow } from "./SetupFlow";

export const metadata: Metadata = {
  title: "Set up your authenticator app",
  description: "Link an authenticator app to your Post 237 member portal account and save your recovery codes.",
};

export default async function SetupPage() {
  const step = await nextStep();
  if (step !== "/portal/mfa/setup") redirect(step ?? "/admin");
  return (
    <div className={styles.column}>
      <SetupFlow />
    </div>
  );
}
