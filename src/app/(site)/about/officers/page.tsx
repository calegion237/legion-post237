import type { Metadata } from "next";
import Link from "next/link";
import { A } from "@/components/A";
import { PageMasthead } from "@/components/PageMasthead";
import { findImage, Picture } from "@/components/Picture";
import { PanelSection, SideLayout } from "@/components/SideLayout";
import { getOfficers, getSite } from "@/lib/content";
import { formatDate } from "@/lib/format";
import styles from "../pages.module.css";

export const metadata: Metadata = {
  title: "Post Officers",
  description: "Current officers of American Legion Post 237, Pleasanton, and how to contact the Post.",
};

const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;

export default async function OfficersPage() {
  const [officers, site] = await Promise.all([getOfficers(), getSite()]);
  const image = findImage("feature-officers");
  const withTerms = officers.current.some((o) => o.term?.end);

  return (
    <>
      <PageMasthead eyebrow="About" title="Post Officers">
        <p>
          Post 237&apos;s officers are volunteers elected by the members. There is no rank in The American Legion; every
          member is welcome to help.
        </p>
      </PageMasthead>

      <SideLayout
        panelLabel="Contact the Post"
        panel={
          <PanelSection title="Contact the Post">
            <p>To reach an officer, call or email the Post and we&apos;ll connect you.</p>
            <p>
              <A href={tel(site.phone)}>{site.phone}</A>
              {site.email && (
                <>
                  <br />
                  <A href={`mailto:${site.email}`}>{site.email}</A>
                </>
              )}
            </p>
          </PanelSection>
        }
      >
        {image && (
          <Picture
            name={image}
            alt="A lectern with a gavel and a U.S. flag in a formal meeting room."
            sizes="(min-width: 64rem) 46rem, 100vw"
            priority
            className={styles.feature}
          />
        )}

        <section aria-labelledby="current-title">
          <h2 id="current-title" className="section-title">
            Current officers
          </h2>
          <table className={styles.table}>
            <caption>
              {withTerms ? "Officers and terms" : `Roster as of ${formatDate(officers.reviewedOn)}`}
            </caption>
            <thead>
              <tr>
                <th scope="col">Office</th>
                <th scope="col">Name</th>
                {withTerms && <th scope="col">Term ends</th>}
              </tr>
            </thead>
            <tbody>
              {officers.current.map((o) => (
                <tr key={o.role}>
                  <th scope="row">{o.role}</th>
                  <td>{o.name}</td>
                  {withTerms && <td>{o.term?.end ? formatDate(o.term.end) : ""}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {officers.pastCommanders.length > 0 && (
          <section aria-labelledby="past-title">
            <h2 id="past-title" className="section-title">
              Past commanders
            </h2>
            <ul className={styles.columns}>
              {officers.pastCommanders.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
            {!officers.pastCommandersComplete && (
              <p className={styles.note}>
                This list is incomplete. If you can help fill in the Post&apos;s history, please contact us.
              </p>
            )}
          </section>
        )}

        <p>
          <Link href="/about" className="more-link">
            <span aria-hidden="true">‹</span> About the Post
          </Link>
        </p>
      </SideLayout>
    </>
  );
}
