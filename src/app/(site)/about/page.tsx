import type { Metadata } from "next";
import Link from "next/link";
import { PageMasthead } from "@/components/PageMasthead";
import { findImage, Picture, type ImageName } from "@/components/Picture";
import { getAbout } from "@/lib/content";
import styles from "./about.module.css";

export const metadata: Metadata = {
  title: "About",
  description:
    "American Legion Post 237 has served veterans, families and the Pleasanton community since 1920. Our mission, officers, history and the Pleasanton Veterans Memorial.",
};

const more: { href: string; label: string; text: string; image?: ImageName }[] = [
  {
    href: "/about/officers",
    label: "Post Officers",
    text: "Who leads the Post this year.",
    image: findImage("feature-officers"),
  },
  {
    href: "/about/history",
    label: "Our History",
    text: "From the 1920 charter to the Veterans Memorial Building.",
    image: "veteran-statue",
  },
  {
    href: "/about/veterans-memorial",
    label: "Pleasanton Veterans Memorial",
    text: "The memorial to Pleasanton's veterans at Pioneer Cemetery.",
    image: "memorial-overview",
  },
  {
    href: "/donate/impact",
    label: "Community Impact",
    text: "Organizations and projects the Post has supported.",
    image: findImage("feature-va-claims"),
  },
];

export default async function AboutPage() {
  const about = await getAbout();

  return (
    <>
      <PageMasthead eyebrow="About" title="About Post 237">
        <p>{about.intro}</p>
      </PageMasthead>

      <div className="page">
        <Picture
          name="hall-hero"
          alt="Front entrance of the Pleasanton Veterans Memorial Building."
          sizes="(min-width: 87rem) 1350px, 100vw"
          priority
          className={styles.banner}
        />

        <section aria-labelledby="pillars-title">
          <h2 id="pillars-title" className="section-title">
            What we stand for
          </h2>
          <p className={styles.lede}>The American Legion&apos;s work rests on four pillars:</p>
          <ul role="list" className={styles.pillars}>
            {about.pillars.map((p) => (
              <li key={p.name} className={styles.pillar}>
                <h3 className={styles.pillarName}>{p.name}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="more-title">
          <h2 id="more-title" className="section-title">
            Learn more about the Post
          </h2>
          <ul role="list" className={styles.cards}>
            {more.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className={styles.card}>
                  {m.image && <Picture name={m.image} alt="" sizes="10rem" className={styles.thumb} />}
                  <span className={styles.cardLabel}>
                    {m.label} <span aria-hidden="true">›</span>
                  </span>
                  <span className={styles.cardText}>{m.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
