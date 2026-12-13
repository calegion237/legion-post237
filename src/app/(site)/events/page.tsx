import { A } from "@/components/A";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { AudienceLabel } from "@/components/AudienceLabel";
import { EventList } from "@/components/EventList";
import { PageMasthead } from "@/components/PageMasthead";
import { findImage, isEmblem, Picture } from "@/components/Picture";
import { getEventSeries, getSite, getUpcomingOccurrences, type Occurrence } from "@/lib/content";
import { describeSchedule, formatMonth } from "@/lib/format";
import styles from "./events.module.css";

export const metadata: Metadata = {
  title: "Events",
  description:
    "Saturday coffee, Post meetings, amateur radio and community events at the Pleasanton Veterans Memorial Building.",
};

const UPCOMING_DAYS = 62;

export default async function EventsPage() {
  await connection();
  const [series, upcoming, site] = await Promise.all([
    getEventSeries(),
    getUpcomingOccurrences({ horizonDays: UPCOMING_DAYS }),
    getSite(),
  ]);
  const regular = series.filter((s) => s.schedule.type !== "once" && s.status === "scheduled");
  const byMonth = Map.groupBy(upcoming, (o: Occurrence) => o.date.slice(0, 7));

  return (
    <>
      <PageMasthead eyebrow="Events" title="Events and gatherings">
        <p>
          Meetings, gatherings and community events of American Legion Post 237. Events marked <strong>Open to the
          public</strong> welcome everyone. <strong>Members</strong> events are for Post members.
        </p>
      </PageMasthead>

      <div className="page">
        <section aria-labelledby="regular-title">
          <h2 id="regular-title" className="section-title">
            Regular schedule
          </h2>
          <ul role="list" className={styles.regular}>
            {regular.map((s) => {
              const image = s.image ? findImage(s.image) : undefined;
              return (
              <li key={s.slug} className={styles.card}>
                {image && (
                  <Link href={`/events/${s.slug}`} tabIndex={-1} aria-hidden="true" className={styles.media}>
                    <Picture
                      name={image}
                      alt=""
                      sizes="10rem"
                      className={isEmblem(image) ? `${styles.image} ${styles.emblem}` : styles.image}
                    />
                  </Link>
                )}
                <h3 className={styles.cardTitle}>
                  <Link href={`/events/${s.slug}`}>{s.title}</Link>
                </h3>
                <p className={styles.when}>{describeSchedule(s.schedule)}</p>
                <p className={styles.where}>
                  {s.location.name}
                  {s.location.access && <> · {s.location.access}</>}
                </p>
                <AudienceLabel audience={s.audience} />
              </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="upcoming-title">
          <h2 id="upcoming-title" className="section-title">
            Upcoming dates
          </h2>
          <p className={styles.note}>
            The next two months, including any cancellations or changes. Check back before you come, or call{" "}
            <A href={`tel:+1${site.phone.replace(/\D/g, "")}`}>{site.phone}</A>.
          </p>
          {byMonth.size === 0 ? (
            <EventList occurrences={[]} empty="No events are scheduled in the next two months." />
          ) : (
            [...byMonth].map(([month, list]) => (
              <div key={month} className={styles.month}>
                <h3 className={styles.monthTitle}>{formatMonth(`${month}-01`)}</h3>
                <EventList occurrences={list} empty="" />
              </div>
            ))
          )}
        </section>

        <p className={styles.archive}>
          <Link href="/events/archive" className="more-link">
            Past events <span aria-hidden="true">›</span>
          </Link>
        </p>
      </div>
    </>
  );
}
