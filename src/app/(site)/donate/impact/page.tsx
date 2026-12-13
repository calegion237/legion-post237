import type { Metadata } from "next";
import { A } from "@/components/A";
import { ButtonLink } from "@/components/Button";
import { PageMasthead } from "@/components/PageMasthead";
import { PendingNotice } from "@/components/PendingNotice";
import { findImage, Picture } from "@/components/Picture";
import { getGiving } from "@/lib/content";
import styles from "../donate.module.css";
import impact from "./impact.module.css";

export const metadata: Metadata = {
  title: "Community Impact",
  description:
    "Organizations American Legion Post 237 supports in the Tri-Valley, including Fisher House, the Taylor Family Foundation and Hope Hospice.",
};

export default async function ImpactPage() {
  const g = await getGiving();
  const image = findImage("feature-impact");

  return (
    <>
      <PageMasthead eyebrow="Donate" title="Community Impact">
        <p>Where Post 237&apos;s time and gifts go in the Tri-Valley.</p>
      </PageMasthead>

      <div className="page">
        {!g.approved && (
          <PendingNotice>Current partners, dates and photos are being confirmed with the Post.</PendingNotice>
        )}

        <div className={styles.intro}>
          {image && (
            <Picture
              name={image}
              alt="Two people folding a handmade red, white and blue quilt."
              sizes="(min-width: 48rem) 50vw, 100vw"
              priority
              className={styles.feature}
            />
          )}
          <div>
            <h2 className="section-title">Giving back together</h2>
            <p>{g.impact.intro}</p>
            <ButtonLink href="/donate" size="lg">
              Support this work
            </ButtonLink>
          </div>
        </div>

        <h2 className="section-title">Organizations we support</h2>
        <ul role="list" className={impact.partners}>
          {g.impact.partners.map((p) => (
            <li key={p.name} className={impact.partner}>
              <h3 className={impact.name}>{p.name}</h3>
              <p>{p.about}</p>
              <p className={impact.role}>{p.postRole}</p>
              <A href={p.url} className="more-link">
                Visit {p.name} <span aria-hidden="true">›</span>
              </A>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
