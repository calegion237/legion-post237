import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { events } from "@content/events";
import { programs } from "@content/programs";
import { legacyRedirects } from "./redirects";

/** The legacy paths listed in the audit's page-by-page migration inventory. */
function auditPaths(): string[] {
  const audit = readFileSync(join("docs", "reference", "Post237-Website-Audit.md"), "utf8");
  const inventory = audit.slice(audit.indexOf("## Page-by-page migration inventory"), audit.indexOf("## Functional requirements"));
  return [...inventory.matchAll(/^\| `(\/[^`]+\.html)`/gm)].map((m) => m[1]);
}

/** Slugs served by the dynamic [slug] routes, from the content records. */
const dynamicSlugs: Record<string, string[]> = {
  programs: programs.map((p) => p.slug),
  events: events.map((e) => e.slug),
};

/** True when an App Router page exists for a path, static or via a [slug] route backed by content. */
function routeExists(path: string): boolean {
  const parts = path.split("/").filter(Boolean);
  if (existsSync(join("src", "app", "(site)", ...parts, "page.tsx"))) return true;
  const [section, slug] = parts;
  return (
    parts.length === 2 &&
    existsSync(join("src", "app", "(site)", section, "[slug]", "page.tsx")) &&
    (dynamicSlugs[section] ?? []).includes(slug)
  );
}

describe("legacy Weebly redirects", () => {
  it("cover every URL in the audit inventory (24 entries)", () => {
    const paths = auditPaths();
    expect(paths).toHaveLength(24);
    const sources = legacyRedirects.map((r) => r.source);
    expect(sources.sort()).toEqual([...paths].sort());
  });

  it("have unique sources", () => {
    const sources = legacyRedirects.map((r) => r.source);
    expect(new Set(sources).size).toBe(sources.length);
  });

  it("all point to pages that exist", () => {
    const missing = legacyRedirects.filter((r) => !routeExists(r.destination)).map((r) => r.destination);
    expect(missing).toEqual([]);
  });

  it("use temporary redirects only for pages awaiting an owner decision", () => {
    const temporary = legacyRedirects.filter((r) => !r.permanent).map((r) => r.source);
    expect(temporary.sort()).toEqual(
      [
        "/vehicles.html",
        "/store/c1/Featured_Products.html",
        "/store/p2/Proud_to_be_a_Veteran_Tee_Shirt.html",
        "/store/p4/Proud_to_be_an_American.html",
      ].sort(),
    );
  });
});
