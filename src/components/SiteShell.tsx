import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

/** The public site's frame: skip link, header, main landmark, footer. The portal has its own frame. */
export function SiteShell({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
