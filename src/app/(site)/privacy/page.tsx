import type { Metadata } from "next";
import { A } from "@/components/A";
import { PageMasthead } from "@/components/PageMasthead";
import { PanelSection, SideLayout } from "@/components/SideLayout";
import { getSite } from "@/lib/content";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What American Legion Post 237 collects when you use this website, and what it does not.",
};

export default async function PrivacyPage() {
  const site = await getSite();

  return (
    <>
      <PageMasthead eyebrow="Privacy" title="Privacy notice">
        <p>This site is built to ask for as little as possible. Here is what that means in practice.</p>
      </PageMasthead>

      <SideLayout
        panelLabel="Privacy in short"
        panel={
          <>
            <PanelSection title="In short">
              <ul role="list">
                <li>No sign-up, forms or ad trackers for visitors.</li>
                <li>No service records or payment details, ever.</li>
                <li>We do not sell your information.</li>
                <li>Members have a private portal, described below.</li>
              </ul>
            </PanelSection>
            <PanelSection title="Questions">
              <p>
                <A href={`mailto:${site.email}`}>{site.email}</A>
                <br />
                <A href={`tel:+1${site.phone.replace(/\D/g, "")}`}>{site.phone}</A>
              </p>
            </PanelSection>
          </>
        }
      >
        <section>
          <h2 className="section-title">What this site collects</h2>
          <p>
            Nothing on the public pages asks you to create an account or fill in a form. We do not run advertising or
            analytics trackers, and we do not set cookies to follow you around the web. The only cookies are the ones the
            member portal sets to keep a member signed in, described below.
          </p>
          <p>
            Like any website, our hosting provider, Cloudflare, receives basic technical information when a page is
            requested, such as your IP address and browser type. It uses that to deliver the site and keep it secure.
          </p>
        </section>

        <section>
          <h2 className="section-title">When you contact us</h2>
          <p>
            If you email {site.name} at <A href={`mailto:${site.email}`}>{site.email}</A> or call{" "}
            <A href={`tel:+1${site.phone.replace(/\D/g, "")}`}>{site.phone}</A>, we receive what you send us, such as
            your name and contact details. Post volunteers use it to answer you, and we do not sell it or share it
            outside the Post and the American Legion.
          </p>
          <p>
            Please do not email service records, medical records or payment details. We will never ask for them through
            this website.
          </p>
        </section>

        <section>
          <h2 className="section-title">The member portal</h2>
          <p>
            Post officers and members use a private portal to run the Post. It is not open to the public, and there is no
            sign-up form: only Active members on the Post roster, and people an administrator adds, can have an account.
          </p>
          <p>
            The portal holds the Post roster exported from American Legion National: each member&apos;s name, Member ID,
            mailing address, email, phone, branch, service era, membership type and dues status. Only the few officers
            who need it can see it, they must use an authenticator app as well as a password, and every sign-in and every
            view of member records is logged. The roster is stored on Supabase, our database provider, and is encrypted
            in transit and at rest. We do not sell it or share it outside the Post and the American Legion.
          </p>
          <p>
            Sign-in emails are sent through Resend. Signing in sets a cookie that keeps you signed in until you sign out.
            Members who want their information corrected or removed from the portal can ask the Adjutant at{" "}
            <A href={`mailto:${site.email}`}>{site.email}</A>.
          </p>
        </section>

        <section>
          <h2 className="section-title">Other sites we link to</h2>
          <p>
            Donations, maps and our Facebook, Instagram and LinkedIn pages are run by other companies, and they have
            their own privacy practices. Links to them open in a new tab.
          </p>
        </section>

        <section>
          <h2 className="section-title">Questions</h2>
          <p>
            Write to <A href={`mailto:${site.email}`}>{site.email}</A> and a Post officer will reply.
          </p>
        </section>
      </SideLayout>
    </>
  );
}
