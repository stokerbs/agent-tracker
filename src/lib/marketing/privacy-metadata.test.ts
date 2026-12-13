import { describe, expect, it } from "vitest";
import { privacyMetadata } from "./privacy-metadata";
import { getPrivacyNotice, PRIVACY_PATH } from "./privacy-notice";

describe("marketing privacy social metadata", () => {
  it.each(["th", "en", "zh"] as const)("uses the %s policy URL, localized text and a social image", (lang) => {
    const metadata = privacyMetadata(lang);
    expect(metadata.alternates?.canonical).toBe(PRIVACY_PATH[lang]);
    expect(metadata.openGraph).toMatchObject({
      url: `https://detectivepulse.com${PRIVACY_PATH[lang]}`,
      description: getPrivacyNotice(lang).description,
      images: [{ url: "https://detectivepulse.com/api/og", width: 1200, height: 630 }],
    });
    expect(metadata.openGraph?.title).not.toContain("Operations Command Center");
    expect(metadata.alternates?.languages).toEqual({ th: "/privacy", en: "/en/privacy", "zh-CN": "/zh/privacy", "x-default": "/en/privacy" });
  });
});
