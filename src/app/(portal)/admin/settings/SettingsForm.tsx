"use client";

import { useActionState, useRef, useState } from "react";
import { Spinner } from "../../Spinner";
import styles from "../admin.module.css";
import { saveSettings } from "./actions";

export type Settings = {
  post_name: string; post_number: string; street: string; mailing_address: string;
  city: string; state: string; zip: string; phone: string; email: string;
  meeting_info: string; notes: string; membership_goal: number | null; goal_set_at: string | null;
};

const sizes = { xs: styles.sizeXs, sm: styles.sizeSm, md: styles.sizeMd, lg: styles.sizeLg } as const;

/** size is how much room the value needs: xs a ZIP code, sm a phone number, md a city or email, lg a street or Post name. */
function Field({ name, label, value, hint, type = "text", size = "md", area }: {
  name: string; label: string; value: string | number | null; hint?: string; type?: string; size?: keyof typeof sizes; area?: boolean;
}) {
  const hintId = hint ? `${name}-hint` : undefined;
  return (
    <div className={`${styles.field} ${sizes[size]}`}>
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
        <h2>The Post</h2>
        <div className={styles.formGrid}>
          <Field name="post_name" label="Post name" value={s.post_name} size="lg" />
          <Field name="post_number" label="Post number" value={s.post_number} size="xs" />
        </div>
        <h2>Address</h2>
        <div className={styles.formGrid}>
          <Field name="street" label="Street address" value={s.street} size="lg" />
        </div>
        <div className={styles.formGrid}>
          <Field name="city" label="City" value={s.city} size="md" />
          <Field name="state" label="State" value={s.state} size="xs" />
          <Field name="zip" label="ZIP code" value={s.zip} size="xs" />
        </div>
        <div className={styles.formGrid}>
          <Field name="mailing_address" label="Mailing address, if different" value={s.mailing_address} size="lg" />
        </div>
        <h2>Contact</h2>
        <div className={styles.formGrid}>
          <Field name="phone" label="Phone" value={s.phone} type="tel" size="sm" />
          <Field name="email" label="Email" value={s.email} type="email" size="md" />
        </div>
      </section>

      <section role="tabpanel" id="panel-other" aria-labelledby="tab-other" hidden={tab !== "other"} className={styles.panel}>
        <h2>Membership goal</h2>
        <p>
          Set the goal each August. The dashboard shows how much of it the Active members have met.
          {s.goal_set_at ? ` Last changed ${new Date(s.goal_set_at).toLocaleDateString("en-US", { dateStyle: "long" })}.` : ""}
        </p>
        <div className={styles.formGrid}>
          <Field name="membership_goal" label="Goal (number of members)" value={s.membership_goal} type="number" size="sm" hint="Leave blank for no goal." />
        </div>
        <h2>Schedule</h2>
        <div className={styles.formGrid}>
          <Field name="meeting_info" label="Meeting schedule and place" value={s.meeting_info} size="lg" area />
        </div>
        <h2>Notes</h2>
        <div className={styles.formGrid}>
          <Field name="notes" label="Notes" value={s.notes} size="lg" area hint="For officers only. Not shown on the public website." />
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
