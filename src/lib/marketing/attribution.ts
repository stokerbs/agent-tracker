import { PUBLIC_LANDING_PATHS } from "./public-paths";
import { MEASUREMENT_CONSENT_KEY, readMeasurementChoice } from "./measurement-consent";

/**
 * Campaign attribution for the TH / EN marketing site.
 *
 * First visit, refreshed on a new tagged acquisition (localStorage, 30-day TTL) on the first marketing
 * page view and attached to every lead write (`/api/marketing/lead`,
 * `/api/marketing/assistant`) so `marketing_leads` can answer "which page,
 * campaign and keyword produced this case" (docs/seo-growth-audit §12.8).
 *
 * Privacy: persistence requires the existing analytics preference. Click IDs
 * additionally require explicit advertising measurement consent. Referrers are
 * reduced to their origin; only known public landing paths are retained.
 * Every field is bounded here AND re-validated server-side.
 * `parseAttribution` is pure and unit-tested; the storage wrappers never throw.
 */
export interface Attribution {
  landing_page: string;
  referrer: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term: string;
  utm_content: string;
  gclid: string;
  fbclid: string;
  /** ISO timestamp of the first marketing page view. */
  first_seen: string;
}

export const ATTRIBUTION_STORAGE_KEY = "dp_attr";
export const ATTRIBUTION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CONSENT_STORAGE_KEY = MEASUREMENT_CONSENT_KEY;
type AttributionConsent = "stats" | "ads";

/** Read the existing preference without changing it or interpreting legacy yes as ads. */
function readConsent(): AttributionConsent | null {
  const choice = readMeasurementChoice();
  if (choice === "ads") return "ads";
  if (choice === "stats" || choice === "yes") return "stats";
  return null;
}

function clearStored(): void {
  try { window.localStorage.removeItem(ATTRIBUTION_STORAGE_KEY); } catch { /* Best effort. */ }
}

function clickId(query: URLSearchParams, name: string, adsConsent: boolean): string {
  if (!adsConsent) return "";
  const values = query.getAll(name);
  if (values.length !== 1) return "";
  if (name === "gclid" && (query.has("gbraid") || query.has("wbraid"))) return "";
  return validClickId(values[0]);
}

export function validClickId(value?: string) {
  return value && /^[A-Za-z0-9_-]{20,200}$/.test(value) && !/^\d+$/.test(value) ? value : "";
}

export function cleanCampaignValue(value: string | null | undefined, max: number) {
  const v = (value ?? "").trim();
  if (!v || /[@<>?#&=]|:\/\/|[\p{Cc}\p{Cf}]/u.test(v) || /^\+\d{7,}$/.test(v)) return "";
  const clipped = v.slice(0, max);
  return /[\uD800-\uDBFF]$/.test(clipped) ? clipped.slice(0, -1) : clipped;
}

function campaign(query: URLSearchParams, name: string, max: number) {
  const values = query.getAll(name);
  return values.length === 1 ? cleanCampaignValue(values[0], max) : "";
}

export const ATTRIBUTION_LIMITS = {
  landing_page: 300,
  referrer: 300,
  utm_source: 100,
  utm_medium: 100,
  utm_campaign: 150,
  utm_term: 150,
  utm_content: 150,
  gclid: 200,
  fbclid: 200,
} as const;

const clip = (v: string | null | undefined, max: number) => (v ?? "").trim().slice(0, max);


export function safeLandingPath(pathname: string): string {
  let decoded: string;
  try { decoded = decodeURIComponent(pathname.split(/[?#]/, 1)[0]); } catch { return "/"; }
  if (!decoded.startsWith("/") || decoded.startsWith("//") || /[\\\u0000-\u001f]/.test(decoded)) return "/";
  decoded = decoded.replace(/\/$/, "") || "/";
  if (PUBLIC_LANDING_PATHS.has(decoded)) return new URL(decoded, "https://detectivepulse.com").pathname;
  if (/^\/en\/articles(?:\/|$)/.test(decoded)) return "/en/articles";
  if (/^\/zh\/articles(?:\/|$)/.test(decoded)) return "/zh/articles";
  if (/^\/articles(?:\/|$)/.test(decoded)) return "/articles";
  if (decoded === "/en" || decoded.startsWith("/en/")) return "/en";
  if (decoded === "/zh" || decoded.startsWith("/zh/")) return "/zh";
  return "/";
}

/** Pure: build the attribution record from the current URL + document referrer. */
export function parseAttribution(url: URL, referrer: string, now: Date = new Date(), adsConsent = false): Attribution {
  const q = url.searchParams;
  const gclid = clickId(q, "gclid", adsConsent);
  const campaignId = q.getAll("gad_campaignid");
  const googleCampaign = gclid && campaignId.length === 1 && /^\d{1,20}$/.test(campaignId[0]) ? campaignId[0] : "";
  // Internal navigation is not a referrer; only keep an external origin.
  let ref = "";
  try {
    if (referrer) {
      const r = new URL(referrer);
      if (/^https?:$/.test(r.protocol) && r.host.replace(/^www\./, "") !== url.host.replace(/^www\./, "")) ref = r.origin;
    }
  } catch {
    ref = "";
  }
  return {
    landing_page: safeLandingPath(url.pathname),
    referrer: clip(ref, ATTRIBUTION_LIMITS.referrer),
    utm_source: campaign(q, "utm_source", ATTRIBUTION_LIMITS.utm_source),
    utm_medium: campaign(q, "utm_medium", ATTRIBUTION_LIMITS.utm_medium),
    utm_campaign: campaign(q, "utm_campaign", ATTRIBUTION_LIMITS.utm_campaign) || googleCampaign,
    utm_term: campaign(q, "utm_term", ATTRIBUTION_LIMITS.utm_term),
    utm_content: campaign(q, "utm_content", ATTRIBUTION_LIMITS.utm_content),
    gclid,
    fbclid: clickId(q, "fbclid", adsConsent),
    first_seen: now.toISOString(),
  };
}

/** Never combine a prior campaign with a new Google click. Ignore plain internal navigation. */
export function shouldReplace(existing: Attribution | null, incoming: Attribution): boolean {
  if (!existing) return true;
  if (incoming.gclid) return existing.gclid !== incoming.gclid;
  if (incoming.fbclid) return existing.fbclid !== incoming.fbclid;
  if (!incoming.utm_source && !incoming.utm_campaign && !incoming.utm_medium) return false;
  return incoming.utm_source !== existing.utm_source || incoming.utm_medium !== existing.utm_medium ||
    incoming.utm_campaign !== existing.utm_campaign || incoming.utm_content !== existing.utm_content ||
    incoming.utm_term !== existing.utm_term;
}

function storedRecord(value: Attribution, consent: AttributionConsent): string {
  return JSON.stringify({
    ...value,
    // Bind saved click IDs to the exact permission record under which they were
    // captured. A later opt-in must not resurrect pre-consent or legacy IDs.
    adConsent: consent === "ads" ? window.localStorage.getItem(CONSENT_STORAGE_KEY) : undefined,
  });
}

function readStored(consent: AttributionConsent): Attribution | null {
  try {
    const raw = window.localStorage.getItem(ATTRIBUTION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as (Partial<Attribution> & { adConsent?: string }) | null;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || typeof parsed.first_seen !== "string") return null;
    const firstSeen = new Date(parsed.first_seen).getTime();
    if (!Number.isFinite(firstSeen) || firstSeen > Date.now() || Date.now() - firstSeen > ATTRIBUTION_TTL_MS) {
      clearStored();
      return null;
    }
    // Re-sanitise legacy records before using them. Never replay private URLs or
    // click IDs saved before the current advertising permission was granted.
    const url = new URL("https://detectivepulse.com" + safeLandingPath(typeof parsed.landing_page === "string" ? parsed.landing_page : "/"));
    for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"] as const) {
      if (typeof parsed[key] === "string") url.searchParams.set(key, parsed[key]);
    }
    const sameAdPermission = consent === "ads" && parsed.adConsent === window.localStorage.getItem(CONSENT_STORAGE_KEY);
    const safe = parseAttribution(url, typeof parsed.referrer === "string" ? parsed.referrer : "", new Date(firstSeen), sameAdPermission);
    // Drop old identifiers on downgrade and strip paths from older referrers.
    const record = storedRecord(safe, consent);
    if (record !== raw) window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, record);
    return safe;
  } catch {
    return null;
  }
}

/** Capture first-touch attribution only after the visitor's existing opt-in. */
export function captureAttribution(): Attribution | null {
  if (typeof window === "undefined") return null;
  const consent = readConsent();
  if (!consent) {
    clearStored();
    return null;
  }
  try {
    const existing = readStored(consent);
    const incoming = parseAttribution(new URL(window.location.href), document.referrer, new Date(), consent === "ads");
    if (!shouldReplace(existing, incoming)) return existing;
    window.localStorage.setItem(ATTRIBUTION_STORAGE_KEY, storedRecord(incoming, consent));
    return incoming;
  } catch {
    return null;
  }
}

/** Recheck consent on every read, including after a same-tab preference change. */
export function getAttribution(): Attribution | null {
  if (typeof window === "undefined") return null;
  const consent = readConsent();
  if (!consent) {
    clearStored();
    return null;
  }
  return readStored(consent) ?? captureAttribution();
}
