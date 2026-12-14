"use client";

import { useActionState } from "react";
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

export function SettingsForm({ s }: { s: Settings }) {
  const [state, run, pending] = useActionState(saveSettings, null);
  return (
    <form action={run}>
      <section className={styles.panel} aria-labelledby="goal-h">
        <h2 id="goal-h">Membership goal</h2>
        <p>
          Set the goal each August. The dashboard shows how much of it the Active members have met.
          {s.goal_set_at ? ` Last changed ${new Date(s.goal_set_at).toLocaleDateString("en-US", { dateStyle: "long" })}.` : ""}
        </p>
        <div className={styles.formGrid}>
          <Field name="membership_goal" label="Goal (number of members)" value={s.membership_goal} type="number" hint="Leave blank for no goal." />
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="post-h">
        <h2 id="post-h">The Post</h2>
        <div className={styles.formGrid}>
          <Field name="post_name" label="Post name" value={s.post_name} />
          <Field name="post_number" label="Post number" value={s.post_number} />
          <Field name="department" label="Department" value={s.department} />
          <Field name="website" label="Website" value={s.website} />
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="contact-h">
        <h2 id="contact-h">Address and contact</h2>
        <div className={styles.formGrid}>
          <Field name="street" label="Street address" value={s.street} wide />
          <Field name="city" label="City" value={s.city} />
          <Field name="state" label="State" value={s.state} />
          <Field name="zip" label="ZIP code" value={s.zip} />
          <Field name="mailing_address" label="Mailing address, if different" value={s.mailing_address} wide />
          <Field name="phone" label="Phone" value={s.phone} type="tel" />
          <Field name="email" label="Email" value={s.email} type="email" />
        </div>
      </section>

      <section className={styles.panel} aria-labelledby="other-h">
        <h2 id="other-h">Other</h2>
        <div className={styles.formGrid}>
          <Field name="meeting_info" label="Meeting schedule and place" value={s.meeting_info} wide area />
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
