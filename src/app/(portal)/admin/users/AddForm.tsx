"use client";

import { useActionState } from "react";
import { assignableRoles } from "@/lib/portal/roles";
import { Spinner } from "../../Spinner";
import styles from "../admin.module.css";
import { addUser } from "./actions";

export function AddForm({ memberId }: { memberId: string }) {
  const [state, run, pending] = useActionState(addUser, null);
  return (
    <form action={run} className={styles.inlineForm}>
      <input type="hidden" name="memberId" value={memberId} />
      <label className="visually-hidden" htmlFor={`role-${memberId}`}>
        Role to give
      </label>
      <div className={styles.field}>
        <select id={`role-${memberId}`} name="role" defaultValue="">
        <option value="">No role (member only)</option>
        {assignableRoles.map((r) => (
          <option key={r.key} value={r.key}>
            {r.label}
          </option>
        ))}
        </select>
      </div>
      <button type="submit" className={styles.button} disabled={pending}>
        {pending ? (
          <>
            <Spinner />
            Adding...
          </>
        ) : (
          "Add"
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
