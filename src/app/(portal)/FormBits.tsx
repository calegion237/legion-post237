"use client";

import { useFormStatus } from "react-dom";
import styles from "./portal.module.css";

export function Submit({ children, busy = "Working..." }: { children: React.ReactNode; busy?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={styles.button} disabled={pending}>
      {pending ? busy : children}
    </button>
  );
}

export function Notice({ state }: { state: { error?: string; message?: string } | null }) {
  if (state?.error)
    return (
      <p role="alert" className={styles.error}>
        {state.error}
      </p>
    );
  if (state?.message)
    return (
      <p role="status" className={styles.success}>
        {state.message}
      </p>
    );
  return null;
}
