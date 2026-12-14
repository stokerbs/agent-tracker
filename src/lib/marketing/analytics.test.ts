// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("@next/third-parties/google", () => ({ sendGTMEvent: vi.fn() }));

import { langForPath, currentPage } from "./analytics";

describe("langForPath", () => {
  it("maps marketing paths to their language", () => {
    expect(langForPath("/")).toBe("th");
    expect(langForPath("/นักสืบชู้สาว")).toBe("th");
    expect(langForPath("/en")).toBe("en");
    expect(langForPath("/en/contact")).toBe("en");
    expect(langForPath("/zh")).toBe("zh");
    expect(langForPath("/zh/pricing")).toBe("zh");
  });
  it("does not treat look-alike prefixes as a language", () => {
    expect(langForPath("/english")).toBe("th");
    expect(langForPath("/zhou")).toBe("th");
  });
});

describe("currentPage", () => {
  it("is SSR-safe (empty string without a window)", () => {
    expect(currentPage()).toBe("");
  });
});

import { afterEach } from "vitest";
import { sendGTMEvent } from "@next/third-parties/google";
import { analyticsPayload, track, type MarketingEvent } from "./analytics";

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("privacy-safe event queue", () => {
  it("discards pre-consent and declined interactions instead of replaying them later", () => {
    track({ event: "contact_click", channel: "phone", page: "/en/contact" });
    expect(sendGTMEvent).not.toHaveBeenCalled();
    vi.stubGlobal("window", { localStorage: { getItem: () => `no:${Date.now() + 60_000}` } });
    track({ event: "contact_click", channel: "phone", page: "/en/contact" });
    expect(sendGTMEvent).not.toHaveBeenCalled();
  });
  it("sends an interaction only after existing opt-in, without changing its event semantics", () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => `stats:${Date.now() + 60_000}` } });
    track({ event: "contact_click", channel: "phone", page: "/en/contact" });
    expect(sendGTMEvent).toHaveBeenCalledExactlyOnceWith({ event: "contact_click", channel: "phone", page: "/en/contact" });
  });
  it("does not forward PII, inquiry text, unique references or private URLs from callers", () => {
    const payload = analyticsPayload({ event: "lead_submitted", case_type: "private@example.com", locale: "en", page: "/cases/private-record-id?phone=123", name: "Test", phone: "123", email: "private@example.com", lead_ref: "CN-secret", message: "Private case text" } as unknown as MarketingEvent);
    expect(payload).toEqual({ event: "lead_submitted", locale: "en", page: "/" });
    expect(analyticsPayload({ event: "zh_intake_submitted", service: "due_diligence", country: "private@example.com", budget_range: "private", urgency: "private", lead_ref: "secret", page: "/zh/contact" } as unknown as MarketingEvent)).toEqual({ event: "zh_intake_submitted", service: "due_diligence", page: "/zh/contact" });
  });
  it("keeps recruitment measurement separate and excludes free-text position values", () => {
    expect(analyticsPayload({ event: "career_application", position: "field", locale: "en" })).toEqual({ event: "career_application", position: "field", locale: "en" });
    expect(analyticsPayload({ event: "career_application", position: "private@example.com", locale: "en" } as unknown as MarketingEvent)).toEqual({ event: "career_application", locale: "en" });
  });
  it("rejects unknown event names and arbitrary server error text", () => {
    expect(analyticsPayload({ event: "generate_lead", message: "private" } as unknown as MarketingEvent)).toBeNull();
    expect(analyticsPayload({ event: "zh_intake_error", reason: "private@example.com", page: "/zh/contact" })).toEqual({ event: "zh_intake_error", page: "/zh/contact" });
  });
});
