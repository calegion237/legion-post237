"use client";

import { useActionState } from "react";
import { submitRecoveryCode } from "../../actions";
import { Notice, Submit } from "../../../FormBits";
import styles from "../../../portal.module.css";

export function RecoveryForm() {
  const [state, action] = useActionState(submitRecoveryCode, null);
  return (
    <form action={action} className={styles.card}>
      <div>
        <h1>Use a recovery code</h1>
        <p className={styles.lede}>
          Type one of the recovery codes you saved. It works once, and then you will set up your authenticator app again on a
          new phone.
        </p>
      </div>
      <Notice state={state} />
      <div className={styles.field}>
        <label htmlFor="code">Recovery code</label>
        <input id="code" name="code" type="text" autoComplete="off" autoCapitalize="characters" spellCheck={false} required />
        <span className={styles.hint}>It looks like ABCD-EFGH-JKLM.</span>
      </div>
      <Submit busy="Checking...">Use this code</Submit>
    </form>
  );
}
