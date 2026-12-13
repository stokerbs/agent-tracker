import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { getMarketingPages } from "./content";
import { SERVICE_PAGES } from "./pages";
import { isKnownPublicMarketingPath, shouldRedirectMarketingWww } from "./public-paths";

function appPages(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? appPages(path) : entry.name === "page.tsx" ? [path] : [];
  });
}

describe("Edge-safe public marketing canonical scope", () => {
  it("recognizes all current Thai marketing pages without loading registries in middleware", () => {
    for (const slug of new Set([...getMarketingPages().map((page) => page.slug), ...SERVICE_PAGES.th.map((page) => page.slug)])) {
      expect(isKnownPublicMarketingPath(`/${slug}`), slug).toBe(true);
      expect(isKnownPublicMarketingPath(`/${encodeURIComponent(slug)}`), slug).toBe(true);
    }
    const source = readFileSync(join(process.cwd(), "src/lib/marketing/public-paths.ts"), "utf8");
    expect(source).not.toMatch(/^import\s/m);
    expect(source).not.toMatch(/(?:require\(|node:fs|server-only)/);
  });

  it("never redirects any operational or authentication page, even on www", () => {
    for (const group of ["(auth)", "(dashboard)", "(portal)", "(portal-auth)", "review"]) {
      for (const file of appPages(join(process.cwd(), "src/app", group))) {
        const route = file.replace(`${process.cwd()}/src/app`, "").replace(/\/\([^/]+\)/g, "").replace(/\/page\.tsx$/, "");
        expect(shouldRedirectMarketingWww("www.detectivepulse.com", "GET", route), route).toBe(false);
      }
    }
  });

  it.each(["//en/contact", "/en%2F..%2Fcases", "/en/../cases", "/en/./contact", "/en\\contact", "/%invalid", "/zh/%00", "/en%5ccontact", "/unknown-app", "/api/marketing/lead", "/auth/callback"])("rejects ambiguous or nonmarketing path %s", (path) => {
    expect(isKnownPublicMarketingPath(path)).toBe(false);
    expect(shouldRedirectMarketingWww("www.detectivepulse.com", "GET", path)).toBe(false);
  });

  it("requires an exact canonical alias and read method", () => {
    for (const host of [null, "detectivepulse.com", "detectivepulse.app", "www.detectivepulse.com.evil.test", "www.detectivepulse.com:3000"]) {
      expect(shouldRedirectMarketingWww(host, "GET", "/en")).toBe(false);
    }
    for (const method of ["POST", "PUT", "DELETE", "PATCH", "OPTIONS"]) {
      expect(shouldRedirectMarketingWww("www.detectivepulse.com", method, "/en")).toBe(false);
    }
  });
});
