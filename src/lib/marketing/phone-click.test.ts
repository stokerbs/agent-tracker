import { describe, expect, it } from "vitest";
import { isBusinessPhone } from "./phone-click";
import { CONTACT } from "./contact";
import { validClickId, cleanCampaignValue } from "./attribution";

describe("phone tap attribution", () => {
  it("recognizes only the two business dial formats", () => {
    expect(isBusinessPhone(CONTACT.phoneTel)).toBe(true);
    expect(isBusinessPhone("tel:" + CONTACT.phoneDisplay)).toBe(true);
    expect(isBusinessPhone("tel:+66000000000")).toBe(false);
    expect(isBusinessPhone(CONTACT.whatsappUrl)).toBe(false);
  });
  it("drops malformed IDs and URL or email campaign values", () => {
    expect(validClickId("123456789012345678901")).toBe("");
    expect(validClickId("gclid-can-be-a-test-value")).toBe("gclid-can-be-a-test-value");
    expect(cleanCampaignValue("https://example.org/?q=secret", 100)).toBe("");
    expect(cleanCampaignValue("private@example.org", 100)).toBe("");
    expect(cleanCampaignValue("กลุ่มโฆษณา 1", 100)).toBe("กลุ่มโฆษณา 1");
  });
});
