"use client";

import { useActionState, useState } from "react";
import { signIn } from "../actions";
import { Notice, Submit } from "../../FormBits";
import styles from "../../portal.module.css";

export function SignInForm() {
  const [state, action] = useActionState(signIn, null);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className={styles.card}>
      <div>
        <h1>Sign in</h1>
        <p className={styles.lede}>Use the Member ID printed on your membership card.</p>
      </div>
      <Notice state={state} />
      <div className={styles.field}>
        <label htmlFor="username">Member ID</label>
        <input id="username" name="username" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required />
      </div>
      <div className={styles.field}>
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required />
        <button type="button" className={styles.plain} onClick={() => setShow(!show)} aria-pressed={show}>
          {show ? "Hide password" : "Show password"}
        </button>
      </div>
      <Submit busy="Signing in...">Sign in</Submit>
    </form>
  );
}
