import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FAQ_TH, FAQ_EN } from "./faq";
import { SERVICE_PAGES } from "./pages";
import { FAQ_ZH_HOME } from "./zh/home";
import { ZH_SERVICE_PAGES } from "./zh/pages";

// Owner decision 2026-12-13: client cancellation after work has started.
// This must not drift back to all cancellations or only on-site field work.
const RULE = {
  th: "หากผู้ว่าจ้างยกเลิกหลังเริ่มงาน จะไม่คืนเงินมัดจำ",
  en: "If the client cancels after work has started, the deposit is non-refundable.",
  zh: "如客户在工作开始后取消委托，首期款不予退还",
};

describe("owner-approved cancellation condition across marketing languages", () => {
  it("keeps the same start-of-work trigger in home FAQs and pricing/hiring pages", () => {
    const th = [
      ...FAQ_TH.map((q) => q.a),
      ...SERVICE_PAGES.th.flatMap((p) => [
        ...p.faq.map((q) => q.a),
        ...p.sections.flatMap((s) => [...s.body, ...(s.bullets ?? [])]),
      ]),
    ].filter((text) => /ยกเลิก.*มัดจำ|มัดจำ.*ยกเลิก/.test(text));
    const en = [
      ...FAQ_EN.map((q) => q.a),
      ...SERVICE_PAGES.en.flatMap((p) => [
        ...p.faq.map((q) => q.a),
        ...p.sections.flatMap((s) => [...s.body, ...(s.bullets ?? [])]),
      ]),
    ].filter((text) => /cancel.*deposit|deposit.*cancel/i.test(text));
    const zh = [
      ...FAQ_ZH_HOME.map((q) => q.a),
      ...ZH_SERVICE_PAGES.flatMap((p) => [
        ...p.faq.map((q) => q.a),
        ...p.sections.flatMap((s) => [...s.body, ...(s.bullets ?? [])]),
      ]),
    ].filter((text) => /取消.*首期款|首期款.*取消/.test(text));

    for (const [language, texts] of Object.entries({ th, en, zh })) {
      expect(texts.length, `${language}: keep all home and service terms covered`).toBe(3);
      for (const text of texts) {
        expect(text).toContain(RULE[language as keyof typeof RULE]);
        expect(text).not.toMatch(/field work|ลงพื้นที่แล้ว/);
      }
    }
  });

  it("keeps standalone home process notices and the migrated English page consistent", () => {
    const files = [
      ["src/components/marketing/marketing-home.tsx", RULE.th],
      ["src/components/marketing/marketing-home-en.tsx", RULE.en],
      ["src/content/marketing/en/hire-a-private-detective.md", RULE.en],
    ];
    for (const [path, rule] of files) {
      expect(readFileSync(join(process.cwd(), path), "utf8"), path).toContain(rule);
    }
  });
});
