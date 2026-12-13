import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { PageMasthead } from "@/components/PageMasthead";
import { findImage, Picture } from "@/components/Picture";
import { ProgramStatus } from "@/components/ProgramStatus";
import { getPrograms } from "@/lib/content";
import styles from "./programs.module.css";

export const metadata: Metadata = {
  title: "Programs",
  description:
    "Post 237 programs: Amateur Radio Club (W6TAL), college scholarship, Oratorical Contest and Boys & Girls State.",
};

export default async function ProgramsPage() {
  await connection();
  const programs = await getPrograms();

  return (
    <>
      <PageMasthead eyebrow="Programs" title="Programs">
        <p>
          For students, families, counselors and radio operators: what each program offers, who it&apos;s for, and
          what to do next.
        </p>
      </PageMasthead>
      <div className="page">
        <ul role="list" className={styles.grid}>
          {programs.map((p) => {
            const image = findImage(`program-${p.slug}`);
            return (
            <li key={p.slug} className={styles.card}>
              {image && (
                <Link href={`/programs/${p.slug}`} tabIndex={-1} aria-hidden="true" className={styles.media}>
                  <Picture name={image} alt="" sizes="(min-width: 48rem) 45vw, 100vw" className={styles.image} />
                </Link>
              )}
              <h2 className={styles.title}>
                <Link href={`/programs/${p.slug}`}>{p.name}</Link>
              </h2>
              <ProgramStatus program={p} />
              <p className={styles.summary}>{p.summary}</p>
              <p className={styles.audience}>
                <strong>For:</strong> {p.audience}
              </p>
              <Link href={`/programs/${p.slug}`} className="more-link">
                Details and next steps <span aria-hidden="true">›</span>
              </Link>
            </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
