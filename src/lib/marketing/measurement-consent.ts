/** The existing public-site preference; no additional cookie or consent flow. */
export const MEASUREMENT_CONSENT_KEY = "dp-site-analytics-v1";
export const MEASUREMENT_CONSENT_EVENT = "dp-measurement-consent-changed";
export type MeasurementChoice = "yes" | "no" | "stats" | "ads";
let preferenceWriteFailed = false;

/** A failed preference write must not reactivate a stale stored opt-in. */
export function setMeasurementPreferenceFailure(failed: boolean): void {
  preferenceWriteFailed = failed;
}

export function readMeasurementChoice(): MeasurementChoice | null {
  if (typeof window === "undefined") return null;
  if (preferenceWriteFailed) return "no";
  try {
    const saved = window.localStorage.getItem(MEASUREMENT_CONSENT_KEY) ?? "";
    if (!/^(yes|no|stats|ads):\d{1,16}$/.test(saved)) return null;
    const [choice, until] = saved.split(":");
    if (!Number.isFinite(Number(until)) || Number(until) <= Date.now()) return null;
    return choice === "yes" || choice === "no" || choice === "stats" || choice === "ads" ? choice : null;
  } catch { return null; }
}

export function hasAnalyticsConsent(): boolean {
  const choice = readMeasurementChoice();
  return choice === "yes" || choice === "stats" || choice === "ads";
}

// Capture only the consent record. Never send it, or replay a submission
// after an opt-in, expiry, revocation or replacement.
export function prepareAnalyticsLead() {
  const record = () => {
    const choice = readMeasurementChoice();
    if (choice !== "ads" && choice !== "stats" && choice !== "yes") return null;
    try { return window.localStorage.getItem(MEASUREMENT_CONSENT_KEY); }
    catch { return null; }
  };
  const before = record();
  let used = false;
  const canRecordLegacy = () => !!before && before === record();
  const recordAnalytics = () => {
    if (used) return;
    used = true;
    if (!before?.startsWith("yes:") && canRecordLegacy()) document.dispatchEvent(new Event("dp-owner-lead-confirmed"));
  };
  return {canRecordLegacy, recordAnalytics};
}

/** Google Consent Mode v2; personalized advertising stays disabled for every choice. */
export function googleConsentState(choice: MeasurementChoice | null) {
  return {
    analytics_storage: choice === "yes" || choice === "stats" || choice === "ads" ? "granted" : "denied",
    ad_storage: choice === "ads" ? "granted" : "denied",
    ad_user_data: choice === "ads" ? "granted" : "denied",
    ad_personalization: "denied",
  } as const;
}

// The preserved agency container and the Ads tag run in the same document.
// Never replace the queue or send a second default after an opt-in.
let initializedLayer: unknown[] | undefined;
let applied: MeasurementChoice | null | undefined;
export function marketingTag(...args: unknown[]) {
  const target = window as unknown as { dataLayer?: unknown[] };
  if (args.length) (target.dataLayer ??= []).push(arguments);
}
export function syncGoogleConsent() {
  const target = window as unknown as { dataLayer?: unknown[] };
  const layer = target.dataLayer ??= [];
  if (initializedLayer !== layer) {
    marketingTag("consent", "default", googleConsentState(null));
    marketingTag("set", { allow_google_signals: false, allow_ad_personalization_signals: false });
    initializedLayer = layer;
    applied = undefined;
  }
  const next = readMeasurementChoice();
  if (next !== applied) {
    marketingTag("consent", "update", googleConsentState(next));
    applied = next;
  }
  return next;
}
