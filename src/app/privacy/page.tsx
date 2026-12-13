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
                <li>No accounts, forms or ad trackers.</li>
                <li>No service records or payment details, ever.</li>
                <li>We do not sell your information.</li>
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
            Nothing on this site asks you to create an account or fill in a form. We do not run advertising or analytics
            trackers, and we do not set cookies to follow you around the web.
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
