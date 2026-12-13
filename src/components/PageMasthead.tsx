import type { ReactNode } from "react";
import styles from "./PageMasthead.module.css";

/** Title block for interior pages: eyebrow, headline, brass rule and an optional intro. */
export function PageMasthead({
  eyebrow,
  title,
  align = "left",
  children,
}: {
  eyebrow?: string;
  title: string;
  align?: "left" | "center";
  children?: ReactNode;
}) {
  return (
    <div className={align === "center" ? `${styles.masthead} ${styles.center}` : styles.masthead}>
      {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
      <h1 className={styles.title}>{title}</h1>
      <span className={styles.rule} aria-hidden="true" />
      {children && <div className={styles.intro}>{children}</div>}
    </div>
  );
}
