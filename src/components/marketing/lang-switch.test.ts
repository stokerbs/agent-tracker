import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LangSwitch } from "./lang-switch";

vi.mock("next/navigation", () => ({ usePathname: () => "/en" }));

describe("crawlable marketing language navigation", () => {
  it("renders all language destinations before any interaction with an initially hidden panel", () => {
    const html = renderToStaticMarkup(createElement(LangSwitch));
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('hidden=""');
    for (const [lang, href] of [["th", "/"], ["en", "/en"], ["zh-CN", "/zh"]]) {
      expect(html).toContain(`hrefLang="${lang}"`);
      expect(html).toContain(`href="${href}"`);
    }
  });
});
