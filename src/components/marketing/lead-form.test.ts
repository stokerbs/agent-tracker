import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
vi.mock("next/navigation", () => ({ usePathname: () => "/zh/contact" }));
import { LeadForm } from "./lead-form";

describe("initial consultation forms", () => {
  for (const lang of ["th", "en", "zh"] as const) it(`${lang}: all controls have labels, no documents, mobile-sized text`, () => {
    const html = renderToStaticMarkup(createElement(LeadForm, { lang, chineseIntake: lang === "zh" }));
    for (const control of html.matchAll(/<(input|textarea|select)\b([^>]*)>/g)) {
      const id = /\bid="([^"]+)"/.exec(control[2])?.[1];
      expect(id).toBeTruthy();
      expect(html).toContain(`for="${id}"`);
    }
    expect(html).not.toContain('type="file"');
    expect(html).toContain("text-base");
    expect(html).toContain('aria-busy="false"');
    expect(/<input[^>]+name="consent"[^>]*>/.exec(html)?.[0]).toContain("required");
    const name = /<input[^>]+name="name"[^>]*>/.exec(html)?.[0];
    expect(name).not.toContain("required");
    if (lang === "zh") {
      expect(html).toContain('value="email"');
      expect(html).toContain('value="wechat"');
      expect(html).not.toContain('name="knownInfo"');
      expect(html).not.toContain('name="country"');
    }
  });
});
