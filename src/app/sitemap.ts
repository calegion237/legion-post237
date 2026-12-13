import type { MetadataRoute } from "next";
import { getEventSeries, getPrograms } from "@/lib/content";
import { SITE_URL } from "@/lib/site-url";

/** Fixed pages. Event and program pages are added from the content. */
export const staticPaths = [
  "/",
  "/visit",
  "/events",
  "/events/archive",
  "/veteran-assistance",
  "/join",
  "/join/new-members",
  "/programs",
  "/services/flag-retirement",
  "/services/honor-guard",
  "/donate",
  "/donate/impact",
  "/about",
  "/about/history",
  "/about/officers",
  "/about/veterans-memorial",
  "/privacy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [events, programs] = await Promise.all([getEventSeries(), getPrograms()]);
  const paths = [
    ...staticPaths,
    ...events.map((e) => `/events/${e.slug}`),
    ...programs.map((p) => `/programs/${p.slug}`),
  ];
  return paths.map((p) => ({ url: p === "/" ? SITE_URL : `${SITE_URL}${p}` }));
}
