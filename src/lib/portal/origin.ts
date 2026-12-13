import "server-only";
import { headers } from "next/headers";
import { SITE_URL } from "@/lib/site-url";

/**
 * The address used in emailed links. In production it is always the real site, never taken from request headers, so
 * nobody can make the Post email a link that points somewhere else. Only a local development server may use its own host.
 */
export async function origin(): Promise<string> {
  if (process.env.NODE_ENV === "production") return SITE_URL;
  const host = (await headers()).get("host") ?? "";
  return /^localhost(:d+)?$/.test(host) ? `http://${host}` : SITE_URL;
}
