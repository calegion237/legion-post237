import { A } from "@/components/A";
import type { Metadata } from "next";
import Link from "next/link";
import { PageMasthead } from "@/components/PageMasthead";
import { PanelSection, SideLayout } from "@/components/SideLayout";
import { getEvent, getOfficers, getSite } from "@/lib/content";
import { describeSchedule } from "@/lib/format";

export const metadata: Metadata = {
  title: "New Member Guide",
  description:
    "For new Post 237 members: meetings, Saturday coffee, covers and uniforms, officers, and California Legion resources.",
};

const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;

const covers = [
  { color: "Dark blue", level: "Post members and officers" },
  { color: "White top", level: "District officers (we are in District 10, roughly Alameda County)" },
  { color: "All white", level: "Department (state) officers" },
  { color: "Red", level: "National officers" },
];

export default async function NewMembersPage() {
  const [site, general, exec, coffee, officers] = await Promise.all([
    getSite(),
    getEvent("general-meeting"),
    getEvent("executive-committee"),
    getEvent("saturday-coffee"),
    getOfficers(),
  ]);
  const adjutant = officers.current.find((o) => o.role === "Adjutant");

  return (
    <>
      <PageMasthead eyebrow="Join" title="New Member Guide">
        <p>Welcome to Post 237. Here is what to expect and how to get involved.</p>
      </PageMasthead>

      <SideLayout
        panelLabel="Key dates and contacts"
        panel={
          <>
            <PanelSection title="Key dates">
              {general && (
                <p>
                  <strong>General meeting</strong>
                  <br />
                  {describeSchedule(general.schedule)}, {general.location.name}
                </p>
              )}
              {exec && (
                <p>
                  <strong>Executive committee</strong>
                  <br />
                  {describeSchedule(exec.schedule)}, {exec.location.name}
                </p>
              )}
              {coffee && (
                <p>
                  <strong>Saturday coffee</strong>
                  <br />
                  {describeSchedule(coffee.schedule)}, {coffee.location.name}
                </p>
              )}
            </PanelSection>
            <PanelSection title="Who to ask">
              <p>
                {adjutant ? `${adjutant.name}, Adjutant` : "The Adjutant"}, can help with membership and uniform
                questions.
              </p>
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
        <section aria-labelledby="meetings-title">
          <h2 id="meetings-title" className="section-title">
            Meetings
          </h2>
          <p>
            The general meeting is where members vote on Post business. It is held in person and is not open to the
            public. Guests are sometimes invited to speak, then leave the meeting room afterward. Social hour is held
            in the social room before and after the meeting.
          </p>
          <p>
            The executive committee meets the first Wednesday of the month. See the <Link href="/events">events
            calendar</Link> for any changes.
          </p>
        </section>

        <section aria-labelledby="coffee-title">
          <h2 id="coffee-title" className="section-title">
            Saturday coffee
          </h2>
          <p>
            Coffee and doughnuts every Saturday morning in the social room. It is the easiest way to get to know other
            members. Bring a friend: all veterans are welcome.
          </p>
        </section>

        <section aria-labelledby="rank-title">
          <h2 id="rank-title" className="section-title">
            No rank, only volunteers
          </h2>
          <p>
            There is no rank in The American Legion. Officers are volunteers elected by the members, and every member
            is encouraged to help where they can.
          </p>
        </section>

        <section aria-labelledby="covers-title">
          <h2 id="covers-title" className="section-title">
            Covers and uniforms
          </h2>
          <p>
            The cover (hat) is the only official uniform item for The American Legion. Members buy their own. Its
            color shows the level of office:
          </p>
          <ul>
            {covers.map((c) => (
              <li key={c.color}>
                <strong>{c.color}:</strong> {c.level}
              </li>
            ))}
          </ul>
          <p>
            Members of the color and honor guard also wear a white shirt and black pants. Covers and other Legion
            items are sold by <A href="https://emblem.legion.org">American Legion Flag &amp; Emblem</A>.
          </p>
        </section>

        <section aria-labelledby="more-title">
          <h2 id="more-title" className="section-title">
            Get to know the Post
          </h2>
          <ul>
            <li>
              <Link href="/about/officers">Post officers</Link>
            </li>
            <li>
              <Link href="/programs">Programs you can help with</Link>
            </li>
            <li>
              <A href="https://calegion.org/resource-library/new-members/">
                New member resources from The American Legion, Department of California
              </A>
            </li>
          </ul>
        </section>
      </SideLayout>
    </>
  );
}
