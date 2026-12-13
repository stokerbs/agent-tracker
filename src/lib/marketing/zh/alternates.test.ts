import { describe, it, expect } from "vitest";
import { zhLinkFor, zhSlugForEn } from "./nav";
import { getZhPage } from "./registry";
import { zhAlternates, thPathFor, enPathFor } from "./alternates";

describe("zhAlternates", () => {
  it("keeps the three published private-investigator guides reciprocal", () => {
    const page = getZhPage("private-investigator-thailand")!;
    expect(page.en).toBe("private-investigator");
    expect(page.th).toBe("private-investigator");
    expect(zhLinkFor(page.slug)?.en).toBe(page.en);
    expect(zhSlugForEn(page.en!)).toBe(page.slug);
    expect(zhAlternates({ zh: `/zh/${page.slug}`, en: enPathFor(page.en), th: thPathFor(page.th) }).languages).toEqual({
      "zh-CN": "/zh/private-investigator-thailand", th: "/private-investigator", en: "/en/private-investigator", "x-default": "/en/private-investigator",
    });
  });
  it("emits zh-CN, th, en and x-default → en when an English page exists", () => {
    expect(zhAlternates({ zh: "/zh/background-check", en: "/en/background-check", th: "/เช็คประวัติบุคคล" })).toEqual({
      canonical: "/zh/background-check",
      languages: { "zh-CN": "/zh/background-check", th: "/เช็คประวัติบุคคล", en: "/en/background-check", "x-default": "/en/background-check" },
    });
  });

  it("falls back x-default to the Chinese page when no counterpart exists", () => {
    expect(zhAlternates({ zh: "/zh/on-site-verification" })).toEqual({
      canonical: "/zh/on-site-verification",
      languages: { "zh-CN": "/zh/on-site-verification", "x-default": "/zh/on-site-verification" },
    });
  });

  it("builds Thai/English counterpart paths without a trailing slash (the served URL)", () => {
    expect(thPathFor("เช็คประวัติบุคคล")).toBe("/เช็คประวัติบุคคล");
    expect(thPathFor(undefined)).toBeUndefined();
    expect(enPathFor("background-check")).toBe("/en/background-check");
  });
});
