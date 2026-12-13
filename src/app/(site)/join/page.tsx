import { A } from "@/components/A";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/Button";
import { PageMasthead } from "@/components/PageMasthead";
import { PanelSection, SideLayout } from "@/components/SideLayout";
import { getMembership, getSite } from "@/lib/content";
import { mailtoTemplate } from "@/lib/mailto";
import styles from "./join.module.css";

export const metadata: Metadata = {
  title: "Join",
  description:
    "Join The American Legion online, then transfer to Post 237 in Pleasanton. Who can join and what to send the Post.",
};

const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;

export default async function JoinPage() {
  const [m, site] = await Promise.all([getMembership(), getSite()]);
  const email = site.email;
  const transferHref = email ? mailtoTemplate(email, m.transfer.subject, m.transfer.fields) : undefined;
  const records = m.links.find((l) => l.url.includes("archives.gov"));
  const faq = m.links.find((l) => l.url.includes("legion.org"));

  return (
    <>
      <PageMasthead eyebrow="Join" title="Join American Legion Post 237">
        <p>
          Serve with fellow veterans in Pleasanton: support local veterans and families, sponsor youth programs, and
          keep the Post&apos;s traditions going. New to the Legion, or moving from another post? Here&apos;s how.
        </p>
      </PageMasthead>

      <SideLayout
        panelLabel="Join in two steps"
        panel={
          <>
            <PanelSection title="1. Join online">
              <p>Join The American Legion on the National website. You&apos;ll pay dues there and get a membership number.</p>
              <p>
                <ButtonLink href={m.joinUrl} size="lg">
                  Join at legion.org
                </ButtonLink>
              </p>
            </PanelSection>
            <PanelSection title="2. Transfer to Post 237">
              <p>Email us your membership number so the {m.contactRole} can bring you into Post 237.</p>
              {transferHref && (
                <p>
                  <ButtonLink href={transferHref} variant="navy">
                    Email a transfer request
                  </ButtonLink>
                </p>
              )}
            </PanelSection>
            <PanelSection title="Questions?">
              <p>
                <A href={tel(site.phone)}>{site.phone}</A>
                {email && (
                  <>
                    <br />
                    <A href={`mailto:${email}`}>{email}</A>
                  </>
                )}
              </p>
            </PanelSection>
          </>
        }
      >
        <section aria-labelledby="how-title">
          <h2 id="how-title" className="section-title">
            How to join
          </h2>
          <ol className={styles.steps}>
            <li>
              <strong>Join online.</strong> Go to <A href={m.joinUrl}>legion.org/join</A>, confirm your eligibility and
              pay your dues. You&apos;ll receive a Legion membership number. Already a Legionnaire in another post? Skip
              this step.
            </li>
            <li>
              <strong>Email us to transfer.</strong> Send an email to{" "}
              {email ? <A href={transferHref}>{email}</A> : "the Post"} with:
              <ul className={styles.fields}>
                {m.transfer.fields.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              Please don&apos;t send discharge papers or payment by email.
            </li>
            <li>
              <strong>We&apos;ll be in touch.</strong> The {m.contactRole} contacts you, and the Post votes you in at the
              next general meeting.
            </li>
            <li>
              <strong>Welcome aboard.</strong> Read the <Link href="/join/new-members">New Member Guide</Link> and come
              to <Link href="/visit">Saturday coffee</Link>.
            </li>
          </ol>
          <p className={styles.inPerson}>
            Prefer to join in person? Call <A href={tel(site.phone)}>{site.phone}</A> or come to Saturday coffee and
            we&apos;ll help you.
          </p>
        </section>

        <section aria-labelledby="eligible-title">
          <h2 id="eligible-title" className="section-title">
            Who can join
          </h2>
          <p>{m.eligibility.summary}</p>
          <p>Eligible periods of service:</p>
          <ul>
            {m.eligibility.periods.map((p) => (
              <li key={p.from}>
                {p.from} to {p.to}
              </li>
            ))}
          </ul>
          <p>All branches are eligible:</p>
          <ul>
            {m.eligibility.branches.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <p>
            The {m.contactRole} may ask for proof of service.
            {records && (
              <>
                {" "}
                Need a copy of your DD-214? <A href={records.url}>Request your records from the National Archives</A>.
              </>
            )}
          </p>
          {faq && (
            <p>
              More about membership: <A href={faq.url}>{faq.label}</A>.
            </p>
          )}
        </section>
      </SideLayout>
    </>
  );
}
