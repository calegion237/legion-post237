import type { Metadata } from "next";
import Link from "next/link";
import { A } from "@/components/A";
import { CrisisBox } from "@/components/CrisisBox";
import { PageMasthead } from "@/components/PageMasthead";
import { findImage, Picture } from "@/components/Picture";
import { ResourceList } from "@/components/ResourceCard";
import { getServices, getSite } from "@/lib/content";
import styles from "./help.module.css";

export const metadata: Metadata = {
  title: "Get Help",
  description:
    "Help for veterans and families: the Veterans Crisis Line, free help with VA claims from accredited service officers, and local referrals from Post 237.",
};

const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;

export default async function GetHelpPage() {
  const [svc, site] = await Promise.all([getServices(), getSite()]);
  const claimsImage = findImage("feature-va-claims");
  const honorImage = findImage("feature-honor-guard");
  const flagImage = findImage("feature-flag-retirement");

  return (
    <>
      <PageMasthead eyebrow="Get Help" title="Help for veterans and families">
        <p>Whether you need someone to talk to now, help with a VA claim, or a pointer to local services, start here.</p>
      </PageMasthead>

      <div className="page">
        <div className={styles.crisis}>
          <CrisisBox line={svc.crisis[0]} />
        </div>

        <div className={styles.paths}>
          <section aria-labelledby="claims-title">
            <h2 id="claims-title" className="section-title">
              Help with VA claims and benefits
            </h2>
            {claimsImage && (
              <Picture
                name={claimsImage}
                alt="A veteran and a volunteer going over paperwork together at a table."
                sizes="(min-width: 64rem) 40vw, 100vw"
                className={styles.feature}
              />
            )}
            <p className={styles.lede}>
              Accredited representatives can file and track VA disability claims and appeals for you, free of charge.
            </p>
            <ResourceList resources={svc.claims} />
          </section>

          <section aria-labelledby="local-title">
            <h2 id="local-title" className="section-title">
              Local help from Post 237
            </h2>
            <p className={styles.lede}>{svc.postRole}</p>
            <p>
              Call <A href={tel(site.phone)}>{site.phone}</A>
              {site.email && (
                <>
                  {" "}
                  or email <A href={`mailto:${site.email}`}>{site.email}</A>
                </>
              )}
              , or talk with us at <Link href="/visit">Saturday coffee</Link>.
            </p>
            {svc.community.length > 0 && (
              <>
                <h3 className={styles.subhead}>Other local services</h3>
                <ResourceList resources={svc.community} />
              </>
            )}
          </section>
        </div>

        <section aria-labelledby="family-title">
          <h2 id="family-title" className="section-title">
            Honoring a veteran
          </h2>
          <ul role="list" className={styles.services}>
            <li>
              <Link href="/services/honor-guard" className={styles.service}>
                {honorImage && (
                  <Picture name={honorImage} alt="" sizes="10rem" className={styles.thumb} />
                )}
                <span className={styles.serviceName}>
                  Honor Guard &amp; Funeral Honors <span aria-hidden="true">›</span>
                </span>
                <span className={styles.serviceText}>
                  Arranging military funeral honors and a burial flag for a veteran.
                </span>
              </Link>
            </li>
            <li>
              <Link href="/services/flag-retirement" className={styles.service}>
                {flagImage && <Picture name={flagImage} alt="" sizes="10rem" className={styles.thumb} />}
                <span className={styles.serviceName}>
                  Flag Retirement <span aria-hidden="true">›</span>
                </span>
                <span className={styles.serviceText}>Where to drop off a worn U.S. flag for respectful retirement.</span>
              </Link>
            </li>
          </ul>
        </section>
      </div>
    </>
  );
}
