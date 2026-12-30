import { getAttribution } from "./attribution";
import { CONTACT } from "./contact";
import { readMeasurementChoice } from "./measurement-consent";
import type { MarketingDocumentLanguage } from "./document-language";

let lastTap = -Infinity;
export function isBusinessPhone(href: string) {
  const digits = href.replace(/^tel:/i, "").replace(/[(). -]/g, "");
  return /^tel:/i.test(href) &&
    (digits === CONTACT.phoneE164 || digits === CONTACT.phoneDisplay.replace(/ /g, ""));
}

// The caller checks for a trusted, unmodified click. Never intercept the dialer.
// Keep this signal distinct from answered calls and successful consultations.
export function recordPhoneIntent(locale: MarketingDocumentLanguage) {
  const choice = readMeasurementChoice();
  if (choice !== "stats" && choice !== "ads" && choice !== "yes") return false;
  const now = performance.now();
  if (now - lastTap < 1500) return false;
  lastTap = now;
  try {
    const a = getAttribution();
    if (a && choice === "ads" && readMeasurementChoice() === choice) {
      void fetch("/api/marketing/phone-click", {
        method: "POST", keepalive: true, credentials: "omit", referrerPolicy: "no-referrer",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_id: crypto.randomUUID(), locale, measurement: choice,
          gclid: a.gclid, utm_source: a.utm_source, utm_medium: a.utm_medium,
          utm_campaign: a.utm_campaign, utm_term: a.utm_term, utm_content: a.utm_content,
        }),
      }).catch(() => undefined);
    }
  } catch { /* A failed first-party request must not prevent GA4 or dialing. */ }
  return true;
}
