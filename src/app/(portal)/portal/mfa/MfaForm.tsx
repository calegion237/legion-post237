"use client";

import { useActionState } from "react";
import { verifyMfa } from "../actions";
import { Notice, Submit } from "../../FormBits";
import styles from "../../portal.module.css";

export function MfaForm({ next }: { next: string }) {
  const [state, action] = useActionState(verifyMfa, null);
  return (
    <form action={action} className={styles.card}>
      <div>
        <p className={styles.eyebrow}>Step 2 of 2</p>
        <h1>Enter your authenticator code</h1>
        <p className={styles.lede}>
          Open your authenticator app and type the 6-digit code for Post 237. This second check protects member information.
        </p>
      </div>
      <Notice state={state} />
      <input type="hidden" name="next" value={next} />
      <div className={styles.field}>
        <label htmlFor="code">6-digit code</label>
        <input
          id="code"
          name="code"
          className={styles.code}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          required
        />
      </div>
      <Submit busy="Checking...">Verify and continue</Submit>
    </form>
  );
}
