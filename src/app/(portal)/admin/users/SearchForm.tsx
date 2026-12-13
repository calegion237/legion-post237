"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Spinner } from "../../Spinner";
import styles from "../admin.module.css";

/** The roster search. Typing stays on the page; the button and field lock and a spinner shows until results arrive. */
export function SearchForm({ initial }: { initial: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <form
      className={styles.searchRow}
      aria-busy={pending}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        start(() => router.push(`/admin/users?q=${encodeURIComponent(value.trim())}`));
      }}
    >
      <div className={styles.field}>
        <label htmlFor="q">Search the roster by name or Member ID</label>
        <input
          id="q"
          name="q"
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="off"
          readOnly={pending}
        />
      </div>
      <button type="submit" className={styles.button} disabled={pending}>
        {pending ? (
          <>
            <Spinner />
            Searching...
          </>
        ) : (
          "Search"
        )}
      </button>
      {pending ? (
        <span role="status" className={styles.sub}>
          Searching the roster...
        </span>
      ) : null}
    </form>
  );
}
