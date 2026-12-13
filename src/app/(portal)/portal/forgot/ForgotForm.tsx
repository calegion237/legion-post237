"use client";

import { useActionState } from "react";
import { requestReset } from "../actions";
import { Notice, Submit } from "../../FormBits";
import styles from "../../portal.module.css";

export function ForgotForm() {
  const [state, action] = useActionState(requestReset, null);
  return (
    <form action={action} className={styles.card}>
      <div>
        <h1>Set or reset your password</h1>
        <p className={styles.lede}>
          Enter your Member ID. We email a link to the address the Post has on file for you. The same steps work for a first
          password and a forgotten one.
        </p>
      </div>
      <Notice state={state} />
      <div className={styles.field}>
        <label htmlFor="username">Member ID</label>
        <input id="username" name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
      </div>
      <Submit busy="Sending...">Email me a link</Submit>
    </form>
  );
}
