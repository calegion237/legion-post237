import { A } from "@/components/A";
import Link from "next/link";
import { connection } from "next/server";
import { ButtonLink } from "@/components/Button";
import { EventList } from "@/components/EventList";
import { Picture } from "@/components/Picture";
import { getEvent, getSite, getUpcomingOccurrences } from "@/lib/content";
import { formatTimeRange } from "@/lib/format";
import styles from "./home.module.css";

const tasks = [
  { href: "/visit", label: "Plan a visit", text: "Saturday coffee, directions and the right entrance." },
  { href: "/join", label: "Join the Post", text: "Eligibility, dues and how to apply." },
  { href: "/veteran-assistance", label: "Get help", text: "Crisis lines, claims help and local referrals." },
  { href: "/events", label: "Events", text: "Meetings, gatherings and community events." },
  { href: "/programs", label: "Programs", text: "Youth programs, scholarship and amateur radio." },
  { href: "/donate", label: "Donate", text: "Support veterans and families in the Tri-Valley." },
];

export default async function HomePage() {
  // Render per request so the events list never shows a past event.
  await connection();
  const [site, coffee, upcoming] = await Promise.all([
    getSite(),
    getEvent("saturday-coffee"),
    getUpcomingOccurrences({ distinct: true, exclude: ["saturday-coffee"], limit: 4 }),
  ]);

  return (
    <>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroCopy}>
          <h1 id="hero-title" className={styles.heroTitle}>
            American Legion Post 237
          </h1>
          <span className={styles.heroRule} aria-hidden="true" />
          <p className={styles.heroPlace}>Pleasanton, California</p>
          <ButtonLink href="/visit" variant="ivory" size="lg">
            Plan a Visit
          </ButtonLink>
        </div>
        <div className={styles.heroMedia}>
          <Picture
            name="hall-hero"
            alt="Front entrance of the Pleasanton Veterans Memorial Building."
            sizes="100vw"
            priority
            narrow={{ name: "hall-hero-phone", media: "(max-width: 47.99rem)", sizes: "100vw" }}
          />
        </div>
      </section>

      <div className={styles.row}>
        <section className={styles.coffee} aria-labelledby="coffee-title">
          <Picture name="saturday-coffee" alt="" sizes="(min-width: 64rem) 28vw, (min-width: 40rem) 45vw, 100vw" className={styles.inset} />
          <div className={styles.coffeeText}>
            <h2 id="coffee-title" className={styles.featureTitle}>
              Saturday Coffee
            </h2>
            <span className={styles.rule} aria-hidden="true" />
            <p className={styles.lede}>
              Join fellow veterans and friends for Saturday Coffee. <strong><em>All veterans are welcome.</em></strong>
            </p>
            {coffee && (
              <p className={styles.details}>
                Saturdays, {formatTimeRange(coffee.schedule.start, coffee.schedule.end)}
                <br />
                {coffee.location.access}
              </p>
            )}
            <Link href="/visit" className={styles.more}>
              Plan your visit <span aria-hidden="true">›</span>
            </Link>
          </div>
        </section>

        <section className={styles.events} aria-labelledby="events-title">
          <div className={styles.eventsHeader}>
            <h2 id="events-title" className={styles.featureTitle}>
              Upcoming Events
            </h2>
            <Link href="/events" className={styles.more}>
              View Calendar <span aria-hidden="true">›</span>
            </Link>
          </div>
          <EventList
            occurrences={upcoming}
            empty={
              <>
                No other events are posted right now. Call <A href={`tel:+1${site.phone.replace(/\D/g, "")}`}>{site.phone}</A>{" "}
                for the latest schedule.
              </>
            }
          />
        </section>
      </div>

      <section className={styles.memorial} aria-labelledby="memorial-title">
        <Picture
          name="veteran-statue"
          alt="Bronze statue of a seated veteran on a granite bench engraved: Greater love hath no man than this, that a man lay down his life for his country."
          sizes="(min-width: 64rem) 580px, 100vw"
          className={styles.inset}
        />
        <div>
          <h2 id="memorial-title" className={styles.featureTitle}>
            Veterans Memorial Building
          </h2>
          <span className={styles.rule} aria-hidden="true" />
          <p className={styles.lede}>Home of American Legion Post 237 in Pleasanton.</p>
          <Link href="/about" className={styles.more}>
            Learn About the Post <span aria-hidden="true">›</span>
          </Link>
        </div>
      </section>

      <section className={styles.tasks} aria-labelledby="tasks-title">
        <h2 id="tasks-title" className={styles.tasksTitle}>
          How can we help?
        </h2>
        <ul role="list" className={styles.taskList}>
          {tasks.map((t) => (
            <li key={t.href}>
              <Link href={t.href} className={styles.task}>
                <span className={styles.taskLabel}>
                  {t.label} <span aria-hidden="true">›</span>
                </span>
                <span className={styles.taskText}>{t.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
