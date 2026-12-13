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

describe("contact appearance", () => {
  for (const lang of ["th", "en", "zh"] as const) it(`${lang}: offers an accessible contact channel group without changing the submission contract`, () => {
    const html = renderToStaticMarkup(createElement(LeadForm, { lang, chineseIntake: lang === "zh", appearance: "contact" }));
    expect(html).toContain('class="dp-contact-form');
    expect(html).toContain('class="dp-contact-notice"');
    expect(html).toContain('role="note"');
    expect(html).toContain("dp-contact-control");
    expect(html).toContain("dp-contact-submit");
    expect(html).toContain('<details class="dp-contact-optional">');
    expect(html).not.toContain('type="file"');
    expect(html).not.toContain('<select id="_R_0_-channel"');
    const radios = [...html.matchAll(/<input\b[^>]*type="radio"[^>]*>/g)].map((match) => match[0]);
    expect(radios).toHaveLength(lang === "zh" ? 2 : 4);
    expect(radios.filter((radio) => /\bchecked=""/.test(radio))).toHaveLength(1);
    for (const radio of radios) expect(radio).toContain('name="contactChannel"');
    for (const control of html.matchAll(/<(input|textarea|select)\b([^>]*)>/g)) {
      const id = /\bid="([^"]+)"/.exec(control[2])?.[1];
      expect(id).toBeTruthy();
      expect(html).toContain(`for="${id}"`);
    }
    for (const field of ["caseType", "contact", "contactChannel", "message", "consent"]) expect(html).toContain(`name="${field}"`);
    expect(/<input[^>]+name="consent"[^>]*>/.exec(html)?.[0]).toContain("required");
    if (lang === "zh") {
      expect(html).toContain("<span>微信</span>");
      expect(radios.find((radio) => radio.includes('value="email"'))).toContain('checked=""');
      expect(radios.find((radio) => radio.includes('value="wechat"'))).not.toContain('checked=""');
      expect(/<input[^>]+name="contact"[^>]*>/.exec(html)?.[0]).toContain('type="email"');
    } else {
      for (const value of ["phone", "line", "whatsapp", "email"]) expect(radios.some((radio) => radio.includes(`value="${value}"`))).toBe(true);
    }
  });

  it("keeps the default appearance and Chinese WeChat default for other marketing pages", () => {
    const html = renderToStaticMarkup(createElement(LeadForm, { lang: "zh", chineseIntake: true }));
    expect(html).not.toContain("dp-contact-");
    expect(html).toContain('name="contactChannel"');
    expect(html).not.toContain('type="radio"');
    expect(html).toContain('<option value="wechat" selected="">');
    expect(html).not.toContain("<details");
  });
});
