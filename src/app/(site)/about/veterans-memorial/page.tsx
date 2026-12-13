import type { Metadata } from "next";
import Link from "next/link";
import { A } from "@/components/A";
import { PageMasthead } from "@/components/PageMasthead";
import { Picture } from "@/components/Picture";
import { PanelSection, SideLayout } from "@/components/SideLayout";
import { getAbout } from "@/lib/content";
import { formatDate } from "@/lib/format";
import styles from "../pages.module.css";

export const metadata: Metadata = {
  title: "Pleasanton Veterans Memorial",
  description:
    "The Pleasanton Veterans Memorial at Pioneer Cemetery, dedicated November 12, 2016, honors the veterans of Pleasanton. Led by VFW Post 6298 and American Legion Post 237.",
};

export default async function VeteransMemorialPage() {
  const { memorial: m } = await getAbout();

  return (
    <>
      <PageMasthead eyebrow="About" title="Pleasanton Veterans Memorial">
        <p>At Pleasanton Pioneer Cemetery, honoring the veterans of Pleasanton.</p>
      </PageMasthead>

      <SideLayout
        panelLabel="Visit the memorial"
        panel={
          <>
            <PanelSection title="Visit the memorial">
              <dl className={styles.facts}>
                <dt>Where</dt>
                <dd>
                  {m.location.name}
                  <br />
                  {m.location.address}
                  <br />
                  <A href={m.location.mapUrl}>Map and directions</A>
                </dd>
                <dt>Dedicated</dt>
                <dd>
                  <time dateTime={m.dedicated}>{formatDate(m.dedicated)}</time>
                </dd>
              </dl>
              <p>{m.visit}</p>
            </PanelSection>
            {m.credit && (
              <PanelSection title="Photos">
                <p>
                  <A href={m.credit.url}>{m.credit.label}</A>
                </p>
              </PanelSection>
            )}
          </>
        }
      >
        <figure className={styles.figure}>
          <Picture
            name="memorial-overview"
            alt="The Pleasanton Veterans Memorial: a kneeling bronze Marine on a granite pedestal, surrounded by seven flagpoles, granite monoliths for each branch and three granite benches."
            sizes="(min-width: 64rem) 46rem, 100vw"
            priority
            className={styles.feature}
          />
        </figure>
        <p>{m.intro}</p>

        {m.sections.map((s) => (
          <section key={s.heading}>
            <h2 className="section-title">{s.heading}</h2>
            {s.body.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
        ))}

        <div className={styles.gallery}>
          <Picture
            name="memorial-marine"
            alt="Close view of the bronze Marine, his hand on a helmet resting on an upturned rifle."
            sizes="(min-width: 64rem) 22rem, 50vw"
            className={styles.galleryImage}
          />
          <Picture
            name="memorial-lincoln"
            alt="Granite monolith inscribed with words from Lincoln's Second Inaugural Address and 'A quiet place to visit and pay respect and homage to those who have served.'"
            sizes="(min-width: 64rem) 22rem, 50vw"
            className={styles.galleryImage}
          />
        </div>
        {m.credit && (
          <p className={styles.note}>
            <A href={m.credit.url}>{m.credit.label}</A>
          </p>
        )}

        {m.gallery && (
          <p>
            <A href={m.gallery.url}>{m.gallery.label}</A>
          </p>
        )}
        <p className={styles.note}>
          Not to be confused with the Veterans Memorial Building on Main Street, the Post&apos;s home.{" "}
          <Link href="/visit">Visit the Post</Link>.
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
