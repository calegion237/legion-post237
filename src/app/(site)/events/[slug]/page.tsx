import { A } from "@/components/A";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AudienceLabel } from "@/components/AudienceLabel";
import { EventList } from "@/components/EventList";
import { PageMasthead } from "@/components/PageMasthead";
import { findImage, isEmblem, Picture } from "@/components/Picture";
import { getEvent, getEventSeries, getProgram, getSite, getUpcomingOccurrences } from "@/lib/content";
import { describeSchedule } from "@/lib/format";
import styles from "../events.module.css";
import detail from "./detail.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getEventSeries()).map((e) => ({ slug: e.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  return event ? { title: event.title, description: event.summary } : {};
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const event = await getEvent(slug);
  if (!event) notFound();
  await connection();

  const [next, site, program] = await Promise.all([
    getUpcomingOccurrences({ slug, limit: event.schedule.type === "once" ? 1 : 6, horizonDays: 400 }),
    getSite(),
    event.program ? getProgram(event.program) : undefined,
  ]);
  const recurring = event.schedule.type !== "once";
  const over = next.length === 0;
  const contactPhone = event.contact?.phone ?? site.phone;
  const image = event.image ? findImage(event.image) : undefined;

  return (
    <>
      <PageMasthead eyebrow={recurring ? "Recurring event" : "Event"} title={event.title}>
        <p>{event.summary}</p>
      </PageMasthead>

      <div className={`page ${detail.layout}`}>
        <aside className={detail.facts} aria-label="Event details">
          <dl>
            <dt>When</dt>
            <dd>{describeSchedule(event.schedule)}</dd>
            <dt>Where</dt>
            <dd>
              {event.location.name}
              {event.location.address && (
                <>
                  <br />
                  {event.location.address}
                </>
              )}
              {event.location.access && (
                <>
                  <br />
                  {event.location.access}
                </>
              )}
              {event.location.mapUrl && (
                <>
                  <br />
                  <A href={event.location.mapUrl}>Directions</A>
                </>
              )}
            </dd>
            <dt>Who</dt>
            <dd>
              <AudienceLabel audience={event.audience} />
            </dd>
            <dt>Contact</dt>
            <dd>
              {event.contact?.name && (
                <>
                  {event.contact.name}
                  {event.contact.role && `, ${event.contact.role}`}
                  <br />
                </>
              )}
              <A href={`tel:+1${contactPhone.replace(/\D/g, "")}`}>{contactPhone}</A>
              {event.contact?.email && (
                <>
                  <br />
                  <A href={`mailto:${event.contact.email}`}>{event.contact.email}</A>
                </>
              )}
            </dd>
            {program && (
              <>
                <dt>Program</dt>
                <dd>
                  <Link href={`/programs/${program.slug}`}>{program.name}</Link>
                </dd>
              </>
            )}
          </dl>
          {event.registrationUrl && !over && (
            <p>
              <A href={event.registrationUrl} className="more-link">
                Register <span aria-hidden="true">›</span>
              </A>
            </p>
          )}
        </aside>
        <div className="prose">
          {image && (
            <Picture
              name={image}
              alt={event.imageAlt}
              sizes="(min-width: 64rem) 46rem, 100vw"
              priority
              className={isEmblem(image) ? `${detail.feature} ${detail.emblem}` : detail.feature}
            />
          )}
          {event.status === "cancelled" && (
            <p className={detail.alert} role="status">
              This {recurring ? "series" : "event"} has been cancelled.
            </p>
          )}
          {!recurring && over && event.status !== "cancelled" && (
            <p className={detail.alert}>This event has passed.</p>
          )}
          {event.description && <p>{event.description}</p>}
          {event.recap && <p>{event.recap}</p>}

          {recurring && (
            <section aria-labelledby="dates-title">
              <h2 id="dates-title" className="section-title">
                Next dates
              </h2>
              <EventList occurrences={next} empty="No upcoming dates are scheduled." linked={false} />
            </section>
          )}

          {event.links.length > 0 && (
            <ul className={detail.links}>
              {event.links.map((l) => (
                <li key={l.url}>
                  <A href={l.url}>{l.label}</A>
                </li>
              ))}
            </ul>
          )}

          <p className={styles.archive}>
            {!recurring && over ? (
              <Link href="/events/archive" className="more-link">
                <span aria-hidden="true">‹</span> Past events
              </Link>
            ) : (
              <Link href="/events" className="more-link">
                <span aria-hidden="true">‹</span> All events
              </Link>
            )}
          </p>
        </div>

      </div>
    </>
  );
}
