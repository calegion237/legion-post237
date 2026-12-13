import type { Metadata } from "next";
import Link from "next/link";
import { PageMasthead } from "@/components/PageMasthead";
import { Picture } from "@/components/Picture";
import { PanelSection, SideLayout } from "@/components/SideLayout";
import { getAbout } from "@/lib/content";
import styles from "../pages.module.css";

export const metadata: Metadata = {
  title: "Our History",
  description:
    "The history of American Legion Post 237, which first met on June 19, 1920, and the Pleasanton Veterans Memorial Building.",
};

export default async function HistoryPage() {
  const about = await getAbout();

  return (
    <>
      <PageMasthead eyebrow="About" title="Our History">
        <p>A century of service in Pleasanton, and the hall at the heart of it.</p>
      </PageMasthead>

      <div className="page">
        <Picture
          name="hall-hero"
          alt="Front entrance of the Pleasanton Veterans Memorial Building."
          sizes="(min-width: 87rem) 1350px, 100vw"
          priority
          className={`${styles.feature} ${styles.wide}`}
        />
      </div>

      <SideLayout
        panelLabel="Key dates"
        panel={
          about.timeline.length > 0 && (
            <PanelSection title="Key dates">
              <ol role="list" className={styles.timeline}>
                {about.timeline.map((t) => (
                  <li key={`${t.when}-${t.what}`}>
                    <span className={styles.when}>{t.when}</span>
                    <span>{t.what}</span>
                  </li>
                ))}
              </ol>
            </PanelSection>
          )
        }
      >
        {about.history.map((s) => (
          <section key={s.heading}>
            <h2 className="section-title">{s.heading}</h2>
            {s.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
        ))}
        <p>
          See the <Link href="/about/officers">past commanders</Link> and the{" "}
          <Link href="/about/veterans-memorial">Pleasanton Veterans Memorial</Link> at Pioneer Cemetery.
        </p>
        <p>
          <Link href="/about" className="more-link">
            <span aria-hidden="true">‹</span> About the Post
          </Link>
        </p>
      </SideLayout>
    </>
  );
}
