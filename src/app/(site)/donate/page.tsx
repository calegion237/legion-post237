import type { Metadata } from "next";
import Link from "next/link";
import { A } from "@/components/A";
import { ButtonLink } from "@/components/Button";
import { PageMasthead } from "@/components/PageMasthead";
import { PendingNotice } from "@/components/PendingNotice";
import { findImage, Picture } from "@/components/Picture";
import { getGiving, getSite } from "@/lib/content";
import styles from "./donate.module.css";

export const metadata: Metadata = {
  title: "Donate",
  description:
    "Support veterans, servicemembers and youth programs in Pleasanton and the Tri-Valley. Give to American Legion Post 237 by PayPal, Venmo or mail.",
};

const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;

export default async function DonatePage() {
  const [g, site] = await Promise.all([getGiving(), getSite()]);
  const image = findImage("feature-donate");

  return (
    <>
      <PageMasthead eyebrow="Donate" title="Support local veterans">
        <p>{g.intro}</p>
      </PageMasthead>

      <div className="page">
        {!g.approved && (
          <PendingNotice>
            Giving accounts, the mailing address and donation wording are being confirmed by the Post&apos;s Finance
            Officer before this page goes live.
          </PendingNotice>
        )}

        <div className={styles.intro}>
          {image && (
            <Picture
              name={image}
              alt="Volunteers packing care packages with wool socks, snacks and cards at a long table."
              sizes="(min-width: 48rem) 50vw, 100vw"
              priority
              className={styles.feature}
            />
          )}
          <section aria-labelledby="uses-title">
            <h2 id="uses-title" className="section-title">
              Where your gift goes
            </h2>
            <ul className={styles.uses}>
              {g.uses.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
            <Link href="/donate/impact" className="more-link">
              See our community impact <span aria-hidden="true">›</span>
            </Link>
          </section>
        </div>

        <section aria-labelledby="ways-title">
          <h2 id="ways-title" className="section-title">
            Ways to give
          </h2>
          <ul role="list" className={styles.ways}>
            {g.online.map((m) => (
              <li key={m.name} className={styles.way}>
                <h3 className={styles.wayName}>{m.name}</h3>
                <p>{m.description}</p>
                {m.handle && <p className={styles.handle}>{m.handle}</p>}
                <ButtonLink href={m.url} size="lg">
                  {m.label}
                </ButtonLink>
              </li>
            ))}
            <li className={styles.way}>
              <h3 className={styles.wayName}>By mail</h3>
              <p>
                Make your check or money order payable to <strong>{g.mail.payableTo}</strong> and mail it to:
              </p>
              <address className={styles.address}>
                {g.mail.lines.map((line) => (
                  <span key={line}>
                    {line}
                    <br />
                  </span>
                ))}
              </address>
            </li>
          </ul>
        </section>

        {g.vehicle.enabled && (
          <section aria-labelledby="vehicle-title">
            <h2 id="vehicle-title" className="section-title">
              Donate a vehicle
            </h2>
            <p>
              Cars, boats, RVs and motorcycles can be donated through {g.vehicle.provider}.{" "}
              {g.vehicle.instructions} Call <A href={tel(g.vehicle.phone)}>{g.vehicle.phone}</A> or{" "}
              <A href={g.vehicle.url}>donate online</A>.
            </p>
          </section>
        )}

        <section aria-labelledby="questions-title">
          <h2 id="questions-title" className="section-title">
            Questions about giving?
          </h2>
          <p>
            Contact the Post&apos;s Finance Officer at <A href={tel(site.phone)}>{site.phone}</A>
            {site.email && (
              <>
                {" "}
                or <A href={`mailto:${site.email}`}>{site.email}</A>
              </>
            )}
            .
          </p>
        </section>
      </div>
    </>
  );
}
