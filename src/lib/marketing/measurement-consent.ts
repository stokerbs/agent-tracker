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
    const [choice, until] = (window.localStorage.getItem(MEASUREMENT_CONSENT_KEY) ?? "").split(":");
    if (!Number.isFinite(Number(until)) || Number(until) <= Date.now()) return null;
    return choice === "yes" || choice === "no" || choice === "stats" || choice === "ads" ? choice : null;
  } catch { return null; }
}

export function hasAnalyticsConsent(): boolean {
  const choice = readMeasurementChoice();
  return choice === "yes" || choice === "stats" || choice === "ads";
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
