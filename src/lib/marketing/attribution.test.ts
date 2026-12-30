import { afterEach, describe, expect, it, vi } from "vitest";
import { parseAttribution, shouldReplace, ATTRIBUTION_LIMITS, ATTRIBUTION_STORAGE_KEY, captureAttribution, getAttribution, safeLandingPath, type Attribution } from "./attribution";

const now = new Date("2026-10-02T10:00:00Z");

describe("parseAttribution", () => {
  it("captures landing path, utm_* and click ids from the URL", () => {
    const a = parseAttribution(
      new URL("https://detectivepulse.com/นักสืบชู้สาว?utm_source=google&utm_medium=cpc&utm_campaign=th-infidelity&utm_term=สืบชู้&utm_content=ad1&gclid=valid-click-identifier-123"),
      "https://www.google.com/",
      now, true,
    );
    expect(a.landing_page).toBe("/%E0%B8%99%E0%B8%B1%E0%B8%81%E0%B8%AA%E0%B8%B7%E0%B8%9A%E0%B8%8A%E0%B8%B9%E0%B9%89%E0%B8%AA%E0%B8%B2%E0%B8%A7");
    expect(a.utm_source).toBe("google");
    expect(a.utm_medium).toBe("cpc");
    expect(a.utm_campaign).toBe("th-infidelity");
    expect(a.utm_term).toBe("สืบชู้");
    expect(a.utm_content).toBe("ad1");
    expect(a.gclid).toBe("valid-click-identifier-123");
    expect(a.fbclid).toBe("");
    expect(a.referrer).toBe("https://www.google.com");
    expect(a.first_seen).toBe(now.toISOString());
  });

  it("drops internal referrers (same host, with or without www)", () => {
    expect(parseAttribution(new URL("https://detectivepulse.com/en"), "https://www.detectivepulse.com/", now).referrer).toBe("");
    expect(parseAttribution(new URL("https://www.detectivepulse.com/en"), "https://detectivepulse.com/articles", now).referrer).toBe("");
  });

  it("keeps only the external origin, excluding private referrer paths and query strings", () => {
    const a = parseAttribution(new URL("https://detectivepulse.com/"), "https://www.facebook.com/groups/x?fbclid=zzz", now);
    expect(a.referrer).toBe("https://www.facebook.com");
  });

  it("tolerates a malformed referrer", () => {
    expect(parseAttribution(new URL("https://detectivepulse.com/"), "not a url", now).referrer).toBe("");
  });

  it("bounds every field", () => {
    const long = "x".repeat(1000);
    const a = parseAttribution(new URL(`https://detectivepulse.com/${long}?utm_source=${long}&gclid=${long}`), "", now);
    expect(a.landing_page).toBe("/");
    expect(a.utm_source.length).toBe(ATTRIBUTION_LIMITS.utm_source);
    expect(a.gclid).toBe("");
  });
});

describe("shouldReplace", () => {
  const base: Attribution = {
    landing_page: "/", referrer: "", utm_source: "", utm_medium: "", utm_campaign: "", utm_term: "", utm_content: "",
    gclid: "", fbclid: "", first_seen: now.toISOString(),
  };
  it("stores when nothing exists", () => {
    expect(shouldReplace(null, base)).toBe(true);
  });
  it("lets a tagged visit overwrite an untagged first touch", () => {
    expect(shouldReplace(base, { ...base, gclid: "g1" })).toBe(true);
    expect(shouldReplace(base, { ...base, utm_source: "google" })).toBe(true);
  });
  it("replaces a stale campaign with a new click but never with plain navigation", () => {
    expect(shouldReplace({ ...base, utm_source: "google" }, { ...base, gclid: "g2" })).toBe(true);
    expect(shouldReplace({ ...base, gclid: "g1" }, base)).toBe(false);
  });
  it("keeps the first untagged touch over a later untagged one", () => {
    expect(shouldReplace(base, { ...base, landing_page: "/en" })).toBe(false);
  });
});


afterEach(() => { vi.unstubAllGlobals(); });

function browser(choice?: string) {
  const values = new Map<string, string>();
  if (choice) values.set("dp-site-analytics-v1", `${choice}:${Date.now() + 60_000}`);
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
  vi.stubGlobal("window", { localStorage: storage, location: { href: "https://detectivepulse.com/en/contact?utm_source=google&gclid=valid-click-identifier-123" } });
  vi.stubGlobal("document", { referrer: "https://external.example/private/case?secret=1" });
  return { values, storage };
}

describe("attribution consent", () => {
  it("does not persist, replay or attach attribution before opt-in or after refusal", () => {
    for (const choice of [undefined, "no"]) {
      const { values } = browser(choice);
      values.set(ATTRIBUTION_STORAGE_KEY, JSON.stringify({ first_seen: new Date().toISOString(), gclid: "old-click-identifier-123" }));
      expect(captureAttribution()).toBeNull();
      expect(getAttribution()).toBeNull();
      expect(values.has(ATTRIBUTION_STORAGE_KEY)).toBe(false);
    }
  });

  it("supports analytics-only and legacy yes without granting advertising permission", () => {
    for (const choice of ["stats", "yes"]) {
      const { values } = browser(choice);
      const result = captureAttribution();
      expect(result?.utm_source).toBe("google");
      expect(result?.gclid).toBe("");
      expect(result?.referrer).toBe("https://external.example");
      expect(JSON.parse(values.get(ATTRIBUTION_STORAGE_KEY)!)).toMatchObject({ gclid: "", fbclid: "" });
    }
  });

  it("allows a well-formed click ID only with explicit ads consent", () => {
    browser("ads");
    expect(getAttribution()?.gclid).toBe("valid-click-identifier-123");
    const parsed = parseAttribution(new URL("https://detectivepulse.com/?gclid=valid-click-identifier-123"), "", now);
    expect(parsed.gclid).toBe("");
  });

  it("drops stale click identifiers on downgrade and never recovers them on a later upgrade", () => {
    const { storage } = browser("ads");
    expect(captureAttribution()?.gclid).toBe("valid-click-identifier-123");
    storage.setItem("dp-site-analytics-v1", `stats:${Date.now() + 60_000}`);
    expect(getAttribution()?.gclid).toBe("");
    storage.setItem("dp-site-analytics-v1", `ads:${Date.now() + 60_000}`);
    expect(getAttribution()?.gclid).toBe("");
  });

  it("never replays legacy or previous-permission click IDs after a new advertising opt-in", () => {
    const { storage } = browser("ads");
    const legacy = { ...parseAttribution(new URL("https://detectivepulse.com/en?gclid=legacy-click-identifier-123"), "", new Date(), true), adConsent: "ads:old-permission" };
    storage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(legacy));
    expect(getAttribution()?.gclid).toBe("");
    delete (legacy as { adConsent?: string }).adConsent;
    storage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(legacy));
    expect(getAttribution()?.gclid).toBe("");
  });

  it("treats expired preferences and blocked storage as no consent", () => {
    const { storage } = browser("ads");
    storage.setItem("dp-site-analytics-v1", `ads:${Date.now() - 1}`);
    expect(getAttribution()).toBeNull();
    vi.stubGlobal("window", { get localStorage() { throw new Error("blocked"); } });
    expect(captureAttribution()).toBeNull();
    expect(getAttribution()).toBeNull();
  });

  it("revalidates legacy storage and drops invalid or future timestamps", () => {
    const { storage } = browser("ads");
    for (const date of ["not-a-date", new Date(Date.now() + 86_400_000).toISOString()]) {
      storage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify({ first_seen: date }));
      expect(getAttribution()?.first_seen).not.toBe(date);
    }
  });
});

describe("safe landing paths and identifiers", () => {
  it("retains known public routes, including encoded Thai, without query/hash data", () => {
    expect(safeLandingPath("/en/contact?email=private#case")).toBe("/en/contact");
    expect(safeLandingPath("/ติดต่อนักสืบ")).toBe(encodeURI("/ติดต่อนักสืบ"));
    expect(safeLandingPath("/11")).toBe("/");
    expect(safeLandingPath(encodeURI("/นักสืบชู้สาว"))).toBe(encodeURI("/นักสืบชู้สาว"));
    expect(safeLandingPath("/lp/en/infidelity")).toBe("/lp/en/infidelity");
  });

  it("groups dynamic articles and unknown/private routes without storing their slugs", () => {
    expect(safeLandingPath("/en/articles/a-new-published-article")).toBe("/en/articles");
    expect(safeLandingPath("/cases/private-case-id")).toBe("/");
    expect(safeLandingPath("/en/private-case-id")).toBe("/en");
    expect(safeLandingPath("//private.example/path")).toBe("/");
    expect(safeLandingPath("/%invalid")).toBe("/");
    expect(safeLandingPath("/en%2F..%2Fprivate")).toBe("/en");
  });

  it("rejects malformed, duplicate and oversized click IDs even when ads are allowed", () => {
    for (const query of ["gclid=short", "gclid=" + "1".repeat(30), "gclid=" + "x".repeat(201), "gclid=valid-click-identifier-123&gclid=another-click-identifier-123", "fbclid=private%40example.com"]) {
      const result = parseAttribution(new URL("https://detectivepulse.com/?" + query), "", now, true);
      expect(result.gclid).toBe("");
      expect(result.fbclid).toBe("");
    }
  });
});

describe("paid acquisition across pages", () => {
  it("keeps the latest paid visit intact through a plain contact page", () => {
    browser("ads");
    captureAttribution();
    window.location.href = "https://detectivepulse.com/en?gclid=AnotherValidClickForTest123&utm_source=google&utm_medium=cpc&utm_campaign=dp_en&utm_content=c2&utm_term=t1";
    captureAttribution();
    window.location.href = "https://detectivepulse.com/en/contact";
    expect(captureAttribution()).toMatchObject({gclid:"AnotherValidClickForTest123", utm_source:"google",
      utm_medium:"cpc",utm_campaign:"dp_en",utm_content:"c2",utm_term:"t1"});
  });

  it("uses a numeric campaign ID only with a consented unambiguous Google click", () => {
    const url = new URL("https://detectivepulse.com/?gclid=AnotherValidClickForTest123&gad_campaignid=12345678&utm_content=test%40example.org");
    expect(parseAttribution(url, "", now, true)).toMatchObject({utm_campaign:"12345678",utm_content:""});
    expect(parseAttribution(url, "", now, false).utm_campaign).toBe("");
    url.searchParams.set("wbraid","UnexpectedSecondClick123");
    expect(parseAttribution(url, "", now, true).gclid).toBe("");
  });
});
