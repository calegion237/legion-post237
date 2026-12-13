import styles from "./spinner.module.css";

/** A small spinner for inside buttons. Decorative: the button text says what is happening. */
export function Spinner() {
  return <span className={styles.spinner} aria-hidden="true" />;
}

/** A page-sized loading message, announced to screen readers. */
export function LoadingPage({ label = "Loading..." }: { label?: string }) {
  return (
    <div className={styles.loading} role="status">
      <span className={styles.spinner} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
