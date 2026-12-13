import type { Metadata } from "next";
import { ButtonLink } from "@/components/Button";
import { PageMasthead } from "@/components/PageMasthead";
import { SiteShell } from "@/components/SiteShell";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "Page not found",
  description: "That page is not on the American Legion Post 237 site. Here are the places people usually look for.",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <SiteShell>
      <PageMasthead align="center" eyebrow="404" title="We can't find that page">
        <p>
          The page may have moved, or the address may have a typo. These are the places most people are looking for.
        </p>
      </PageMasthead>
      <div className="page">
        <p className={styles.actions}>
          <ButtonLink href="/">Home</ButtonLink>
          <ButtonLink href="/visit">Visit &amp; Contact</ButtonLink>
          <ButtonLink href="/events">Events</ButtonLink>
          <ButtonLink href="/veteran-assistance">Get Help</ButtonLink>
        </p>
      </div>
    </SiteShell>
  );
}
