import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { legacyRedirects } from "./src/lib/redirects";

const nextConfig: NextConfig = {
  // Images ship as pre-generated AVIF/WebP derivatives (see scripts/), so the
  // runtime optimizer, which needs a Cloudflare Images binding, is not used.
  images: { unoptimized: true },
  poweredByHeader: false,
  // The roster upload is a Server Action; the app itself caps files at 2 MB (see admin/roster/actions.ts).
  experimental: { serverActions: { bodySizeLimit: '3mb' } },
  // The old Weebly site's URLs (see src/lib/redirects.ts and docs/legacy-redirects.md).
  async redirects() {
    return legacyRedirects.map(({ source, destination, permanent }) => ({ source, destination, permanent }));
  },
  // The portal is private: never cached, never framed, and it sends no referrer to other sites.
  async headers() {
    const privateHeaders = [
      { key: "Cache-Control", value: "private, no-store, max-age=0" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ];
    return [
      { source: "/admin/:path*", headers: privateHeaders },
      { source: "/portal/:path*", headers: privateHeaders },
    ];
  },
};

export default nextConfig;

// Makes Cloudflare bindings available to `next dev`.
initOpenNextCloudflareForDev();
