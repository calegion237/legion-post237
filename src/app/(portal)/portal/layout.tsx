import { A } from "@/components/A";
import styles from "../portal.module.css";

/** The sign-in frame: a simple banner and footer, no public navigation. */
export default function SignInFrameLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={styles.frame}>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <header className={styles.banner}>
        <span className={styles.rule} aria-hidden="true" />
        <div className={styles.bannerText}>
          <div className={styles.bannerTitle}>American Legion Post 237</div>
          <div className={styles.bannerSub}>Member Portal</div>
        </div>
        <span className={styles.rule} aria-hidden="true" />
      </header>
      <main id="main" tabIndex={-1} className={styles.main}>
        {children}
      </main>
      <footer className={styles.footer}>
        <span>Authorized members only. Sign-ins and record views are logged.</span>
        <span>
          <A href="/privacy">Privacy</A> &nbsp;·&nbsp; <A href="/">calegion237.org</A>
        </span>
      </footer>
    </div>
  );
}
