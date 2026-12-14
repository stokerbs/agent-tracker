import type { Metadata } from "next";
import { CONTACT } from "./contact";
import { getPrivacyNotice, PRIVACY_PATH } from "./privacy-notice";

/** Explicit social metadata prevents the app's root OG identity leaking here. */
export function privacyMetadata(lang: "th" | "en" | "zh"): Metadata {
  const notice = getPrivacyNotice(lang);
  const title = `${notice.title} | ${CONTACT.brand}`;
  const image = `${CONTACT.siteUrl}/api/og`;
  return {
    title: { absolute: title },
    description: notice.description,
    alternates: {
      canonical: PRIVACY_PATH[lang],
      languages: { th: PRIVACY_PATH.th, en: PRIVACY_PATH.en, "zh-CN": PRIVACY_PATH.zh, "x-default": PRIVACY_PATH.en },
    },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      url: `${CONTACT.siteUrl}${PRIVACY_PATH[lang]}`,
      title,
      description: notice.description,
      siteName: CONTACT.brand,
      locale: { th: "th_TH", en: "en_US", zh: "zh_CN" }[lang],
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, description: notice.description, images: [image] },
  };
}
