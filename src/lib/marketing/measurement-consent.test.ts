import { afterEach, describe, expect, it, vi } from "vitest";
import { googleConsentState, hasAnalyticsConsent, MEASUREMENT_CONSENT_KEY, prepareAnalyticsLead, readMeasurementChoice, setMeasurementPreferenceFailure } from "./measurement-consent";

afterEach(() => { vi.unstubAllGlobals(); setMeasurementPreferenceFailure(false); });
const preference = (value: string | null) => vi.stubGlobal("window", { localStorage: { getItem: (key: string) => key === MEASUREMENT_CONSENT_KEY ? value : null } });

describe("existing measurement preference", () => {
  it.each(["no","stats","ads","yes"])("discards a stale response after %s is replaced",choice=>{
    const t = Date.now()+60000;
    preference(choice+":"+t);
    const dispatchEvent = vi.fn();
    vi.stubGlobal("document",{dispatchEvent});
    const pending = prepareAnalyticsLead();
    expect(pending.canRecordLegacy()).toBe(choice!=="no");
    preference("ads:"+(t+1));
    expect(pending.canRecordLegacy()).toBe(false);
    pending.recordAnalytics();
    expect(dispatchEvent).not.toHaveBeenCalled();
  });
  it("fails closed for SSR, missing, malformed, expired and blocked storage", () => {
    expect(readMeasurementChoice()).toBeNull();
    for (const value of [null, "ads:not-a-time", `invalid:${Date.now() + 60_000}`, `ads:${Date.now() - 1}`]) {
      preference(value); expect(hasAnalyticsConsent()).toBe(false);
    }
    vi.stubGlobal("window", { get localStorage() { throw Error("blocked"); } });
    expect(readMeasurementChoice()).toBeNull();
  });
  it("retains stats, ads and legacy yes without upgrading their permissions", () => {
    for (const value of ["stats", "ads", "yes"] as const) {
      preference(`${value}:${Date.now() + 60_000}`);
      expect(readMeasurementChoice()).toBe(value); expect(hasAnalyticsConsent()).toBe(true);
    }
    preference(`no:${Date.now() + 60_000}`); expect(hasAnalyticsConsent()).toBe(false);
  });
  it("fails closed when a preference write fails while an old opt-in remains readable", () => {
    preference(`ads:${Date.now() + 60_000}`);
    expect(hasAnalyticsConsent()).toBe(true);
    setMeasurementPreferenceFailure(true);
    expect(readMeasurementChoice()).toBe("no");
    expect(hasAnalyticsConsent()).toBe(false);
  });
  it("always disables personalized advertising and grants ad measurement only for ads", () => {
    for (const value of [null, "no", "stats", "yes", "ads"] as const) {
      const result = googleConsentState(value);
      expect(result.ad_personalization).toBe("denied");
      expect(result.ad_storage).toBe(value === "ads" ? "granted" : "denied");
      expect(result.ad_user_data).toBe(value === "ads" ? "granted" : "denied");
      expect(result.analytics_storage).toBe(value && value !== "no" ? "granted" : "denied");
    }
  });
});
