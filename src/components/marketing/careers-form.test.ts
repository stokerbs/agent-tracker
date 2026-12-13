import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CareersForm } from "./careers-form";

describe("accessible careers form", () => {
  for (const lang of ["th", "en"] as const) it(`${lang} retains all fields with permanent associated labels`, () => {
    const html = renderToStaticMarkup(createElement(CareersForm, { lang }));
    for (const control of html.matchAll(/<(input|textarea|select)\b([^>]*)>/g)) {
      const id = /\bid="([^"]+)"/.exec(control[2])?.[1];
      expect(id).toBeTruthy();
      expect(html).toContain(`for="${id}"`);
    }
    expect(html).toContain("text-base");
    expect(html).toContain('aria-busy="false"');
    expect(html).toContain(lang === "en" ? '/en/privacy' : '/privacy');
    for (const name of ["name", "phone", "email", "position", "experience", "message", "consent", "website"]) expect(html).toContain(`name="${name}"`);
  });
});
