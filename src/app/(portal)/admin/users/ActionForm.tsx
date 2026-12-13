"use client";

import { useActionState } from "react";
import { Spinner } from "../../Spinner";
import styles from "../admin.module.css";
import type { ActionState } from "./actions";

/** One small button that runs a server action with hidden fields and shows its result beside it. */
export function ActionForm({
  action,
  fields,
  label,
  busy = "Saving...",
  danger = false,
}: {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  fields: Record<string, string>;
  label: string;
  busy?: string;
  danger?: boolean;
}) {
  const [state, run, pending] = useActionState(action, null);
  return (
    <form action={run}>
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button type="submit" className={`${styles.link} ${danger ? styles.danger : ""}`} disabled={pending}>
        {pending ? (
          <>
            <Spinner />
            {busy}
          </>
        ) : (
          label
        )}
      </button>
      {state?.error ? (
        <div role="alert" className={styles.error}>
          {state.error}
        </div>
      ) : null}
      {state?.message ? (
        <div role="status" className={styles.ok}>
          {state.message}
        </div>
      ) : null}
    </form>
  );
}
