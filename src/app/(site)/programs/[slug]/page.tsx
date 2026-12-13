import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { A } from "@/components/A";
import { ButtonLink } from "@/components/Button";
import { EventList } from "@/components/EventList";
import { PageMasthead } from "@/components/PageMasthead";
import { findImage, Picture } from "@/components/Picture";
import { ProgramStatus } from "@/components/ProgramStatus";
import { PanelSection, SideLayout } from "@/components/SideLayout";
import { getEventSeries, getProgram, getPrograms, getSite, getUpcomingOccurrences } from "@/lib/content";
import { mailtoTemplate } from "@/lib/mailto";
import styles from "./program.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getPrograms()).map((p) => ({ slug: p.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const program = await getProgram((await params).slug);
  return program ? { title: program.name, description: program.summary } : {};
}

const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;

export default async function ProgramPage({ params }: Props) {
  const { slug } = await params;
  await connection();
  const program = await getProgram(slug);
  if (!program) notFound();

  const [site, series] = await Promise.all([getSite(), getEventSeries()]);
  const related = series.filter((s) => s.program === slug).map((s) => s.slug);
  const upcoming = (await Promise.all(related.map((s) => getUpcomingOccurrences({ slug: s, limit: 1 })))).flat();
  const image = findImage(`program-${slug}`);
  const closed = program.effectiveStatus === "closed" || program.effectiveStatus === "awaiting-dates";
  const askHref = site.email
    ? mailtoTemplate(site.email, `${program.name} question`, ["Name", "Phone", "Question"])
    : undefined;

  return (
    <>
      <PageMasthead eyebrow="Programs" title={program.name}>
        <p>{program.summary}</p>
      </PageMasthead>

      <SideLayout
        panelLabel="Status and next steps"
        panel={
          <>
            <PanelSection title="Status">
              <ProgramStatus program={program} />
              {program.effectiveStatus === "awaiting-dates" && (
                <p>Dates for the next cycle haven&apos;t been announced yet. Check back, or email us to ask.</p>
              )}
              {program.effectiveStatus === "closed" && <p>Applications for this cycle have closed.</p>}
            </PanelSection>
            <PanelSection title="Next step">
              {program.nextStep && !closed ? (
                <p>
                  <ButtonLink href={program.nextStep.url}>{program.nextStep.label}</ButtonLink>
                </p>
              ) : (
                askHref && (
                  <p>
                    <ButtonLink href={askHref} variant="navy">
                      Email the Post
                    </ButtonLink>
                  </p>
                )
              )}
            </PanelSection>
            <PanelSection title="Contact">
              {program.contact?.name && (
                <p>
                  {program.contact.name}
                  {program.contact.role && (
                    <>
                      <br />
                      {program.contact.role}
                    </>
                  )}
                </p>
              )}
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
          </>
        }
      >
        {image && (
          <Picture
            name={image}
            alt={program.imageAlt}
            sizes="(min-width: 64rem) 46rem, 100vw"
            priority
            className={styles.feature}
          />
        )}
        <p>
          <strong>Who it&apos;s for:</strong> {program.audience}
        </p>
        {program.sections.map((s) => (
          <section key={s.heading}>
            <h2 className="section-title">{s.heading}</h2>
            {s.body.map((para) => (
              <p key={para}>{para}</p>
            ))}
          </section>
        ))}

        {upcoming.length > 0 && (
          <section aria-labelledby="dates-title">
            <h2 id="dates-title" className="section-title">
              Coming up
            </h2>
            <EventList occurrences={upcoming} empty="" />
          </section>
        )}

        {program.links.length > 0 && (
          <section aria-labelledby="links-title">
            <h2 id="links-title" className="section-title">
              Learn more
            </h2>
            <ul>
              {program.links.map((l) => (
                <li key={l.url}>
                  <A href={l.url}>{l.label}</A>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p>
          <Link href="/programs" className="more-link">
            <span aria-hidden="true">‹</span> All programs
          </Link>
        </p>
      </SideLayout>
    </>
  );
}
