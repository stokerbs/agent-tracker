import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { isPublicMarketingRequest } from "./public-request";
import { getMarketingPages } from "./content";
import { SERVICE_PAGES } from "./pages";

describe("public marketing resource scope", () => {
  it("includes every current migrated and registry Thai landing page", () => {
    const slugs = new Set([...getMarketingPages().map((p) => p.slug), ...SERVICE_PAGES.th.map((p) => p.slug)]);
    for (const slug of slugs) {
      expect(isPublicMarketingRequest("detectivepulse.com", `/${slug}`), slug).toBe(true);
      expect(isPublicMarketingRequest("detectivepulse.com", `/${encodeURIComponent(slug)}`), slug).toBe(true);
    }
  });

  it.each(["/", "/privacy", "/careers", "/sample-report", "/en", "/en/contact", "/zh/contact", "/articles/a-guide", "/en/articles/a-guide", "/zh/articles/a-guide", "/lp/en/infidelity", "/lp/infidelity"]) (
    "removes internal translations on the public %s route only", (path) => {
      expect(isPublicMarketingRequest("detectivepulse.com", path)).toBe(true);
      expect(isPublicMarketingRequest("www.detectivepulse.com", path)).toBe(true);
      for (const host of ["detectivepulse.app", "localhost:3000", "preview.vercel.app", "detectivepulse.com.evil.test", null]) {
        expect(isPublicMarketingRequest(host, path)).toBe(false);
      }
    },
  );

  it("preserves translation configuration for every operational/auth page", () => {
    function pages(dir: string): string[] {
      return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        return entry.isDirectory() ? pages(path) : entry.name === "page.tsx" ? [path] : [];
      });
    }
    const groups = ["(auth)", "(dashboard)", "(portal)", "(portal-auth)", "review"];
    for (const group of groups) {
      for (const file of pages(join(process.cwd(), "src/app", group))) {
        const route = file.replace(`${process.cwd()}/src/app`, "").replace(/\/\([^/]+\)/g, "").replace(/\/page\.tsx$/, "");
        expect(isPublicMarketingRequest("detectivepulse.com", route), route).toBe(false);
      }
    }
    for (const path of ["/support", "/api/marketing/lead", "/unknown-future-app", "/enough", "/zh-other", "/%E0%A4%A", "/unknown%25", null]) {
      expect(isPublicMarketingRequest("detectivepulse.com", path), String(path)).toBe(false);
    }
  });
});
