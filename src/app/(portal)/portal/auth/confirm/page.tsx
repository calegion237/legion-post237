import type { Metadata } from "next";
import { A } from "@/components/A";
import styles from "../../../portal.module.css";
import { confirmRecovery } from "../../actions";

export const metadata: Metadata = {
  title: "Continue to set your password",
  description: "Confirm your emailed link to set a new Post 237 member portal password.",
};

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ token_hash?: string; expired?: string }> }) {
  const { token_hash: tokenHash, expired } = await searchParams;
  if (!tokenHash || expired) {
    return (
      <div className={styles.column}>
        <div className={styles.card}>
          <h1>That link has expired</h1>
          <p className={styles.lede}>Links work once and only for a short time. Ask for a new one and use it right away.</p>
          <A href="/portal/forgot">Email me a new link</A>
        </div>
      </div>
    );
  }
  return (
    <div className={styles.column}>
      <form action={confirmRecovery} className={styles.card}>
        <div>
          <h1>Set your password</h1>
          <p className={styles.lede}>Your link is ready. Continue to choose a password for the Post 237 member portal.</p>
        </div>
        <input type="hidden" name="token_hash" value={tokenHash} />
        <button type="submit" className={styles.button}>
          Continue
        </button>
      </form>
    </div>
  );
}
