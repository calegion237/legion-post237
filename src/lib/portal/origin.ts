import "server-only";
import { headers } from "next/headers";

/** The address visitors used to reach the portal, for links in emails (localhost in development). */
export async function origin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "calegion237.org";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}
