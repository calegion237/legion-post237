import type { Metadata } from "next";
import Link from "next/link";
import { A } from "@/components/A";
import { PageMasthead } from "@/components/PageMasthead";
import { findImage, Picture } from "@/components/Picture";
import { getServices } from "@/lib/content";
import styles from "../services.module.css";

export const metadata: Metadata = {
  title: "Flag Retirement",
  description: "Where to drop off worn U.S. flags for respectful retirement in Pleasanton and Dublin.",
};

export default async function FlagRetirementPage() {
  const { flagRetirement: fr } = await getServices();
  const image = findImage("feature-flag-retirement");

  return (
    <>
      <PageMasthead eyebrow="Get Help" title="Flag Retirement">
        <p>{fr.intro}</p>
      </PageMasthead>

      <div className="page">
        <div className={styles.intro}>
          {image && (
            <Picture
              name={image}
              alt="Hands folding a worn U.S. flag into a triangle."
              sizes="(min-width: 48rem) 50vw, 100vw"
              priority
              className={styles.feature}
            />
          )}
          <div>
            <h2 className="section-title">How flags are retired</h2>
            <p>{fr.howRetired}</p>
            <p>
              Drop off flags that are worn, faded or torn at any of the boxes below. Please don&apos;t leave flags
              outside a box.
            </p>
          </div>
        </div>
        <h2 className="section-title">Flag drop boxes</h2>
        <ol role="list" className={styles.boxes}>
          {fr.dropBoxes.map((b) => (
            <li key={b.name} className={styles.box}>
              <h3 className={styles.boxName}>{b.name}</h3>
              <p>{b.location}</p>
              <A href={b.mapUrl} className="more-link">
                Map and directions <span aria-hidden="true">›</span>
              </A>
            </li>
          ))}
        </ol>

        <div className="prose">
          <p>
            <Link href="/veteran-assistance" className="more-link">
              <span aria-hidden="true">‹</span> Get Help
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
