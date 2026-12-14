"use client";

import { useActionState, useRef, useState } from "react";
import { Spinner } from "../../Spinner";
import styles from "../admin.module.css";
import { saveSettings } from "./actions";

export type Settings = {
  post_name: string; post_number: string; department: string; street: string; mailing_address: string;
  city: string; state: string; zip: string; phone: string; email: string; website: string;
  meeting_info: string; notes: string; membership_goal: number | null; goal_set_at: string | null;
};

function Field({ name, label, value, hint, type = "text", wide, area }: {
  name: string; label: string; value: string | number | null; hint?: string; type?: string; wide?: boolean; area?: boolean;
}) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <div className={`${styles.field} ${wide ? styles.fieldWide : ""}`}>
      <label htmlFor={name}>{label}</label>
      {area ? (
        <textarea id={name} name={name} defaultValue={value ?? ""} rows={3} maxLength={2000} aria-describedby={hintId} />
      ) : (
        <input id={name} name={name} type={type} defaultValue={value ?? ""} aria-describedby={hintId}
          {...(name === "membership_goal" ? { inputMode: "numeric" as const, min: 1, step: 1 } : { maxLength: 200 })} />
      )}
      {hint ? <span id={hintId} className={styles.sub}>{hint}</span> : null}
    </div>
  );
}

const TABS = [
  { id: "general", label: "General" },
  { id: "other", label: "Other" },
] as const;

export function SettingsForm({ s }: { s: Settings }) {
  const [state, run, pending] = useActionState(saveSettings, null);
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("general");
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Arrow keys, Home and End move between tabs, as people expect from a tab list.
  function onKey(e: React.KeyboardEvent, i: number) {
    const to = e.key === "ArrowRight" ? (i + 1) % TABS.length : e.key === "ArrowLeft" ? (i + TABS.length - 1) % TABS.length : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    setTab(TABS[to].id);
    refs.current[TABS[to].id]?.focus();
  }

  return (
    // Every tab stays in the page so one Save sends everything; the server does the checking, not the browser.
    <form action={run} noValidate>
      <div role="tablist" aria-label="Post settings" className={styles.tabs}>
        {TABS.map((x, i) => (
          <button
            key={x.id}
            ref={(el) => {
              refs.current[x.id] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${x.id}`}
            aria-selected={tab === x.id}
            aria-controls={`panel-${x.id}`}
            tabIndex={tab === x.id ? 0 : -1}
            className={styles.tab}
            onClick={() => setTab(x.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {x.label}
          </button>
        ))}
      </div>

      <section role="tabpanel" id="panel-general" aria-labelledby="tab-general" hidden={tab !== "general"} className={styles.panel}>
        <div className={styles.formGrid}>
          <Field name="post_name" label="Post name" value={s.post_name} />
          <Field name="post_number" label="Post number" value={s.post_number} />
          <Field name="department" label="Department" value={s.department} />
          <Field name="website" label="Website" value={s.website} />
          <Field name="street" label="Street address" value={s.street} wide />
          <Field name="city" label="City" value={s.city} />
          <Field name="state" label="State" value={s.state} />
          <Field name="zip" label="ZIP code" value={s.zip} />
          <Field name="mailing_address" label="Mailing address, if different" value={s.mailing_address} wide />
          <Field name="phone" label="Phone" value={s.phone} type="tel" />
          <Field name="email" label="Email" value={s.email} type="email" />
        </div>
      </section>

      <section role="tabpanel" id="panel-other" aria-labelledby="tab-other" hidden={tab !== "other"} className={styles.panel}>
        <h2>Membership goal</h2>
        <p>
          Set the goal each August. The dashboard shows how much of it the Active members have met.
          {s.goal_set_at ? ` Last changed ${new Date(s.goal_set_at).toLocaleDateString("en-US", { dateStyle: "long" })}.` : ""}
        </p>
        <div className={styles.formGrid}>
          <Field name="membership_goal" label="Goal (number of members)" value={s.membership_goal} type="number" hint="Leave blank for no goal." />
        </div>
        <h2>Schedule</h2>
        <div className={styles.formGrid}>
          <Field name="meeting_info" label="Meeting schedule and place" value={s.meeting_info} wide area />
        </div>
        <h2>Notes</h2>
        <div className={styles.formGrid}>
          <Field name="notes" label="Notes" value={s.notes} wide area hint="For officers only. Not shown on the public website." />
        </div>
      </section>

      <button type="submit" className={styles.button} disabled={pending}>
        {pending ? (
          <>
            <Spinner />
            Saving...
          </>
        ) : (
          "Save settings"
        )}
      </button>
      {state?.error ? <div role="alert" className={styles.error}>{state.error}</div> : null}
      {state?.message ? <div role="status" className={styles.ok}>{state.message}</div> : null}
    </form>
  );
}
