import type { Metadata } from "next";
import { A } from "@/components/A";
import styles from "../../portal.module.css";
import { ForgotForm } from "./ForgotForm";

export const metadata: Metadata = {
  title: "Set or reset your password",
  description: "Request an emailed link to set or reset your Post 237 member portal password.",
};

export default function ForgotPage() {
  return (
    <div className={styles.column}>
      <ForgotForm />
      <div className={styles.links}>
        <A href="/portal/sign-in">Back to sign in</A>
      </div>
    </div>
  );
}
