"use client";

import { useActionState, useTransition } from "react";
import { A } from "@/components/A";
import { finishEnroll, startEnroll, type EnrollState } from "../../actions";
import { Notice, Submit } from "../../../FormBits";
import { Spinner } from "../../../Spinner";
import styles from "../../../portal.module.css";

export function SetupFlow() {
  const [state, action] = useActionState<EnrollState, FormData>(
    (prev, form) => (prev?.factorId ? finishEnroll(prev, form) : startEnroll()),
    null,
  );
  const [pending, start] = useTransition();

  if (state?.recoveryCodes) {
    return (
      <div className={styles.card}>
        <div>
          <p className={styles.eyebrow}>Almost done</p>
          <h1>Save your recovery codes</h1>
          <p className={styles.lede}>
            If you lose your phone, each of these codes works once to get you back in. They are shown only now. Store them
            somewhere safe, such as a password manager or a printed copy in a locked place.
          </p>
        </div>
        <ul className={styles.codes}>
          {state.recoveryCodes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <A href="/admin" className={styles.button}>
          I have saved them. Continue
        </A>
      </div>
    );
  }

  if (!state?.factorId) {
    return (
      <div className={styles.card}>
        <div>
          <p className={styles.eyebrow}>Step 2 of 2</p>
          <h1>Set up your authenticator app</h1>
          <p className={styles.lede}>
            Your role requires a second check. You will need an authenticator app on your phone, such as Google Authenticator,
            Microsoft Authenticator or 1Password.
          </p>
        </div>
        {state?.error ? <Notice state={state} /> : null}
        <button type="button" className={styles.button} disabled={pending} onClick={() => start(() => action(new FormData()))}>
          {pending ? (
            <>
              <Spinner />
              Preparing...
            </>
          ) : (
            "Begin setup"
          )}
        </button>
      </div>
    );
  }

  return (
    <form action={action} className={styles.card}>
      <div>
        <p className={styles.eyebrow}>Step 2 of 2</p>
        <h1>Scan this code</h1>
        <p className={styles.lede}>Scan the picture with your authenticator app, then type the 6-digit code it shows.</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- a generated SVG data URL */}
      <img className={styles.qr} src={state.qr} alt="QR code for your authenticator app" width={220} height={220} />
      <p className={styles.hint}>
        Cannot scan it? Enter this key in the app instead: <span className={styles.secret}>{state.secret}</span>
      </p>
      <Notice state={state} />
      <div className={styles.field}>
        <label htmlFor="code">6-digit code</label>
        <input
          id="code"
          name="code"
          className={styles.code}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          required
        />
      </div>
      <Submit busy="Checking...">Turn on authenticator</Submit>
    </form>
  );
}
