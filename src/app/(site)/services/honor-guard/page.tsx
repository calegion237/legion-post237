import type { Metadata } from "next";
import Link from "next/link";
import { A } from "@/components/A";
import { PageMasthead } from "@/components/PageMasthead";
import { findImage, Picture } from "@/components/Picture";
import { ResourceList } from "@/components/ResourceCard";
import { PanelSection, SideLayout } from "@/components/SideLayout";
import { getServices, getSite } from "@/lib/content";
import styles from "../services.module.css";

export const metadata: Metadata = {
  title: "Honor Guard & Funeral Honors",
  description:
    "How families arrange military funeral honors and a burial flag for a veteran, and how American Legion Post 237 can help.",
};

const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;

export default async function HonorGuardPage() {
  const [svc, site] = await Promise.all([getServices(), getSite()]);
  const hg = svc.honorGuard;
  const image = findImage("feature-honor-guard");

  return (
    <>
      <PageMasthead eyebrow="Get Help" title="Honor Guard & Funeral Honors">
        <p>
          Every eligible veteran can receive military funeral honors at the family&apos;s request. Here is how to
          arrange them, how to get a burial flag, and how the Post can help.
        </p>
      </PageMasthead>

      <SideLayout
        panelLabel="Contact the Post"
        panel={
          <>
            <PanelSection title="Need the Post's help?">
              <p>{hg.postSupport}</p>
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
            <PanelSection title="What to have ready">
              <ul className={styles.compact}>
                {hg.whatToPrepare.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </PanelSection>
          </>
        }
      >
        {image && (
          <Picture
            name={image}
            alt="White-gloved hands presenting a folded U.S. flag to a family member."
            sizes="(min-width: 64rem) 46rem, 100vw"
            priority
            className={styles.feature}
          />
        )}
        <section aria-labelledby="honors-title">
          <h2 id="honors-title" className="section-title">
            Arranging military funeral honors
          </h2>
          <p>{hg.familyFirstStep}</p>
          <table className={styles.table}>
            <caption>Military funeral honors contacts by branch</caption>
            <thead>
              <tr>
                <th scope="col">Branch</th>
                <th scope="col">Phone</th>
              </tr>
            </thead>
            <tbody>
              {hg.branches.map((b) => (
                <tr key={b.branch}>
                  <th scope="row">{b.branch}</th>
                  <td>
                    <A href={tel(b.phone)}>{b.phone}</A>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="flag-title">
          <h2 id="flag-title" className="section-title">
            Getting a burial flag
          </h2>
          <p>
            Fill out <A href={hg.burialFlag.form.url}>{hg.burialFlag.form.name}</A> (
            {hg.burialFlag.form.description}) and take it to:
          </p>
          <ul>
            {hg.burialFlag.whereToTakeIt.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="more-title">
          <h2 id="more-title" className="section-title">
            More help
          </h2>
          <ResourceList resources={hg.resources} />
          <p>
            <Link href="/veteran-assistance" className="more-link">
              <span aria-hidden="true">‹</span> Get Help
            </Link>
          </p>
        </section>
      </SideLayout>
    </>
  );
}
