import { A } from "@/components/A";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { EventList } from "@/components/EventList";
import { PageMasthead } from "@/components/PageMasthead";
import { Picture } from "@/components/Picture";
import { getEvent, getSite, getUpcomingOccurrences } from "@/lib/content";
import { describeSchedule } from "@/lib/format";
import styles from "./visit.module.css";

export const metadata: Metadata = {
  title: "Visit & Contact",
  description:
    "Find Saturday coffee, the Bernal Avenue entrance and directions to the Pleasanton Veterans Memorial Building, and contact American Legion Post 237.",
};

const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;

export default async function VisitPage() {
  await connection();
  const [site, coffee, general, upcoming] = await Promise.all([
    getSite(),
    getEvent("saturday-coffee"),
    getEvent("general-meeting"),
    getUpcomingOccurrences({ audience: "public", distinct: true, limit: 4 }),
  ]);
  const { address: a, mailingAddress: m } = site;

  return (
    <>
      <PageMasthead eyebrow="Visit & Contact" title="Come by the Post">
        <p>
          American Legion Post 237 meets at the {site.building} in downtown Pleasanton. The easiest way to meet us is
          Saturday coffee. <strong>All veterans are welcome.</strong>
        </p>
      </PageMasthead>

      <div className={`page ${styles.layout}`}>
        <aside className={styles.panel} aria-labelledby="find-us">
          <h2 id="find-us" className={styles.panelTitle}>
            Find us
          </h2>
          <address className={styles.address}>
            {site.building}
            <br />
            {a.street}
            <br />
            {a.city}, {a.state} {a.zip}
          </address>
          <p className={styles.entrance}>
            <strong>Entrance:</strong> {site.entrance}
          </p>
          <p>
            <A href={site.mapUrl} className="more-link">
              Get directions <span aria-hidden="true">›</span>
            </A>
          </p>

          <h2 className={styles.panelTitle}>Call or write</h2>
          <p>
            <A href={tel(site.phone)} className={styles.big}>
              {site.phone}
            </A>
            {site.email && (
              <>
                <br />
                <A href={`mailto:${site.email}`}>{site.email}</A>
              </>
            )}
          </p>
          <p className={styles.muted}>
            Mailing address:
            <br />
            {site.name}
            <br />
            {m.line1}
            <br />
            {m.city}, {m.state} {m.zip}
          </p>
        </aside>

        <div className="prose">
          {coffee && (
            <section aria-labelledby="coffee-title" className={styles.feature}>
              <Picture name="saturday-coffee" alt="" sizes="(min-width: 64rem) 40rem, 100vw" className={styles.inset} />
              <h2 id="coffee-title" className="section-title">
                Saturday coffee
              </h2>
              <p>
                <strong>{describeSchedule(coffee.schedule)}</strong>
                <br />
                {coffee.location.name}. {coffee.location.access}
              </p>
              <p>
                Coffee, doughnuts and conversation with fellow veterans and friends. No membership or sign-up needed.{" "}
                <strong>
                  <em>All veterans are welcome.</em>
                </strong>
              </p>
            </section>
          )}

          <section aria-labelledby="public-title">
            <h2 id="public-title" className="section-title">
              Next public gatherings
            </h2>
            <EventList
              occurrences={upcoming}
              empty={
                <>
                  No public gatherings are posted right now. Call <A href={tel(site.phone)}>{site.phone}</A>.
                </>
              }
            />
            <p>
              <Link href="/events" className="more-link">
                Full calendar <span aria-hidden="true">›</span>
              </Link>
            </p>
          </section>

          {general && (
            <section aria-labelledby="meetings-title">
              <h2 id="meetings-title" className="section-title">
                Post meetings
              </h2>
              <p>
                <strong>{describeSchedule(general.schedule)}</strong>
                <br />
                {general.location.name}
              </p>
              <p>
                The general meeting is the Post&apos;s monthly business meeting for members. Thinking of joining?{" "}
                <Link href="/join">Learn how to join</Link> or come to Saturday coffee first.
              </p>
            </section>
          )}

          <section aria-labelledby="rentals-title">
            <h2 id="rentals-title" className="section-title">
              Renting the hall
            </h2>
            <p>
              The {site.building} is owned and managed by the City of Pleasanton, not by the Post. For event rentals,
              see the <A href={site.cityRentalUrl}>City of Pleasanton event venues page</A>.
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
