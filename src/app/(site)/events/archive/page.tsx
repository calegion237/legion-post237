import { A } from "@/components/A";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { PageMasthead } from "@/components/PageMasthead";
import { findImage, isEmblem, Picture } from "@/components/Picture";
import { getPastEvents } from "@/lib/content";
import { formatDateLong } from "@/lib/format";
import styles from "./archive.module.css";

export const metadata: Metadata = {
  title: "Past Events",
  description: "Service projects, parades, fundraisers and recognitions from American Legion Post 237.",
};

export default async function ArchivePage() {
  await connection();
  const past = await getPastEvents();

  return (
    <>
      <PageMasthead eyebrow="Events" title="Past events">
        <p>Service projects, parades, fundraisers and recognitions from the life of the Post.</p>
      </PageMasthead>
      <div className="page">
        {past.length === 0 ? (
          <p>No past events have been added yet.</p>
        ) : (
          <ol role="list" className={styles.list}>
            {past.map(({ series, occurrence }) => {
              const image = series.image ? findImage(series.image) : undefined;
              return (
              <li key={series.slug} className={styles.item}>
                {image && (
                  <Link href={`/events/${series.slug}`} tabIndex={-1} aria-hidden="true" className={styles.media}>
                    <Picture
                      name={image}
                      alt=""
                      sizes="12rem"
                      className={isEmblem(image) ? `${styles.image} ${styles.emblem}` : styles.image}
                    />
                  </Link>
                )}
                <p className={styles.date}>
                  <time dateTime={occurrence.date}>{formatDateLong(occurrence.date)}</time>
                </p>
                <h2 className={styles.title}>
                  <Link href={`/events/${series.slug}`}>{series.title}</Link>
                </h2>
                <p className={styles.summary}>{series.recap ?? series.summary}</p>
                {series.links.length > 0 && (
                  <ul className={styles.links}>
                    {series.links.map((l) => (
                      <li key={l.url}>
                        <A href={l.url}>{l.label}</A>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
              );
            })}
          </ol>
        )}
        <p>
          <Link href="/events" className="more-link">
            <span aria-hidden="true">‹</span> Upcoming events
          </Link>
        </p>
      </div>
    </>
  );
}
