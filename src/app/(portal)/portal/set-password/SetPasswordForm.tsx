"use client";

import { useActionState } from "react";
import { setPassword } from "../actions";
import { Notice, Submit } from "../../FormBits";
import styles from "../../portal.module.css";

export function SetPasswordForm() {
  const [state, action] = useActionState(setPassword, null);
  return (
    <form action={action} className={styles.card}>
      <div>
        <h1>Choose a password</h1>
        <p className={styles.lede}>Use at least 12 characters. A few ordinary words in a row make a strong, memorable password.</p>
      </div>
      <Notice state={state} />
      <div className={styles.field}>
        <label htmlFor="password">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required />
      </div>
      <div className={styles.field}>
        <label htmlFor="confirm">Type it again</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={12} required />
      </div>
      <Submit busy="Saving...">Save password</Submit>
    </form>
  );
}
