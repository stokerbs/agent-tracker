import { describe, expect, it } from "vitest";
import { acknowledgedLead, categoryLabel, consultationCategory } from "./consultation";

describe("consultation routing and acknowledgment", () => {
  it("selects business and legal services from landing pages in all available languages", () => {
    for (const path of ["/ตรวจสอบธุรกิจและคู่ค้า", "/en/due-diligence-thailand", "/zh/business-due-diligence"]) {
      expect(consultationCategory(encodeURI(path), "Other")).toBe("due_diligence");
    }
    for (const path of ["/สำหรับทนายความ", "/en/for-law-firms"]) expect(consultationCategory(path)).toBe("legal");
    expect(consultationCategory("/en/background-check", "Background check")).toBe("background");
    expect(consultationCategory("/ติดต่อนักสืบ")).toBe("");
    for (const key of ["toString", "constructor", "__proto__"]) expect(consultationCategory("/zh/contact", key)).toBe("");
    expect(categoryLabel("legal", "zh")).toBe("法律调查支持");
  });
  it("accepts only a legitimate successful acknowledgment for measurement", () => {
    expect(acknowledgedLead(true, { ok: true, leadRef: "CN-TEST" }, "")).toBe(true);
    expect(acknowledgedLead(true, { leadRef: "CN-TEST" }, "")).toBe(false);
    expect(acknowledgedLead(true, { ok: true, leadRef: " " }, "")).toBe(false);
    expect(acknowledgedLead(false, { ok: true, leadRef: "CN-TEST" }, "")).toBe(false);
    expect(acknowledgedLead(true, { ok: true, leadRef: "CN-TEST" }, "bot")).toBe(false);
  });
});
