import { describe, expect, it } from "vitest";
import { SITE_URL } from "@/lib/site-url";
import robots from "./robots";
import sitemap, { staticPaths } from "./sitemap";

describe("sitemap", () => {
  it("lists absolute URLs on the public domain, each once", async () => {
    const urls = (await sitemap()).map((s) => s.url);
    expect(urls.every((u) => u === SITE_URL || u.startsWith(`${SITE_URL}/`))).toBe(true);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it("includes event and program pages from the content", async () => {
    const urls = (await sitemap()).map((s) => s.url);
    expect(urls).toContain(`${SITE_URL}/events/saturday-coffee`);
    expect(urls).toContain(`${SITE_URL}/programs/oratorical`);
  });

  it("only lists pages that exist", () => {
    const pages = import.meta.glob("./**/page.tsx");
    const routes = Object.keys(pages).map((f) => f.replace(/^\./, "").replace(/\/\([^/]+\)/g, "").replace(/\/page\.tsx$/, "") || "/");
    for (const path of staticPaths) expect(routes).toContain(path);
  });
});

describe("robots", () => {
  it("points crawlers at the sitemap", () => {
    expect(robots().sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });
});

describe("page metadata", () => {
  it("gives every static page a unique title and description", async () => {
    const modules = import.meta.glob("./**/page.tsx");
    const seen = new Map<string, string>();
    for (const [file, load] of Object.entries(modules)) {
      const mod = (await load()) as { metadata?: { title?: string; description?: string } };
      if (!mod.metadata) continue; // dynamic routes build theirs in generateMetadata; home uses the layout default
      expect(mod.metadata.title, file).toBeTruthy();
      expect(mod.metadata.description, file).toBeTruthy();
      for (const key of [`t:${mod.metadata.title}`, `d:${mod.metadata.description}`]) {
        expect(seen.get(key), `${file} duplicates ${seen.get(key)}`).toBeUndefined();
        seen.set(key, file);
      }
    }
  });
});
