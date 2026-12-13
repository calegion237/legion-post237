import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SITE_URL } from "@/lib/site-url";
import "./globals.css";

const siteName = "American Legion Post 237";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // "./" resolves against each page's own path, so every route is its own canonical URL.
  alternates: { canonical: "./" },
  title: {
    default: "American Legion Post 237 · Pleasanton, California",
    template: "%s · American Legion Post 237",
  },
  description:
    "American Legion Post 237 serves veterans, families and neighbors in Pleasanton and the Tri-Valley. Visit, join, get help, find events and programs, or donate.",
  openGraph: { siteName, type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#071f32",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip-link">
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
