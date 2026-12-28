import { afterEach, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { acknowledgedLead } from "./consultation";

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

async function browser(choice = "ads", host = "detectivepulse.com", protocol = "https:") {
  const scripts: {src: string; referrerPolicy: string; onload: () => void; onerror: () => void}[] = [];
  let saved = choice + ":" + (Date.now() + 60000);
  const fake = {
    location: {host, protocol, search: "?gclid=ExampleClickId123456789&message=private"},
    top: null as unknown, dataLayer: [] as IArguments[],
    localStorage: {getItem: () => saved},
  };
  fake.top = fake;
  vi.stubGlobal("window", fake);
  vi.stubGlobal("document", { createElement: () => ({remove() { /* fixture */ }}), head: { appendChild: (s: typeof scripts[number]) => scripts.push(s) } });
  const api = await import("./direct-ads");
  return { ...api, fake, scripts, set: (next: string) => { saved = next; },
    events: () => fake.dataLayer.filter(a => a[0] === "event").map(a => Array.from(a)) };
}

it.each(["yes", "no", "stats", "", "other"])("does not start Ads for %s", async choice => {
  const b = await browser(choice);
  b.syncDirectAds(); b.prepareDirectLead()();
  expect(b.scripts).toHaveLength(0); expect(b.fake.dataLayer).toHaveLength(0);
});

it.each([["detectivepulse.app","https:"],["detectivepulse.com.evil.test","https:"],["detectivepulse.com","http:"]])("blocks %s %s", async (host, protocol) => {
  const b = await browser("ads", host, protocol);
  b.syncDirectAds(); b.prepareDirectLead()(); expect(b.scripts).toHaveLength(0);
});

it("scopes the shared tag and only signals an acknowledged request once", async () => {
  const b = await browser("ads","www.detectivepulse.com");
  b.syncDirectAds(); b.syncDirectAds();
  expect(b.scripts).toHaveLength(1);
  expect(b.scripts[0]).toMatchObject({referrerPolicy:"no-referrer",src:expect.stringMatching(/gtag\/js\?id=AW-\d+$/)});
  expect(b.fake.dataLayer[0][2]).toMatchObject({ad_personalization:"denied",ad_storage:"denied"});
  b.scripts[0].onload();
  expect(b.fake.dataLayer[2][2]).toMatchObject({ad_personalization:"denied",ad_storage:"granted"});
  expect(b.fake.dataLayer[4][2]).toMatchObject({groups:"dpOwnerAds",allow_enhanced_conversions:false,send_page_view:false,page_location:"https://detectivepulse.com/?gclid=ExampleClickId123456789"});
  for (const [ok, ref, trap] of [[false,"ref",""],[true,"",""],[true,"ref","spam"]] as const) {
    if (acknowledgedLead(ok, {ok,leadRef:ref},trap)) b.prepareDirectLead()();
  }
  expect(b.events()).toHaveLength(0);
  const record = b.prepareDirectLead();
  if (acknowledgedLead(true, {ok:true,leadRef:"private"}, "")) { record(); record(); }
  expect(b.events()).toEqual([["event","conversion",expect.objectContaining({
    send_to: expect.stringMatching(/^AW-\d+\/[a-zA-Z0-9_-]+$/),page_location:"https://detectivepulse.com/",
    page_referrer:"",allow_ad_personalization_signals:false,allow_enhanced_conversions:false,
  })]]);
  expect(JSON.stringify(b.fake.dataLayer)).not.toContain("private");
  expect(JSON.stringify(b.events())).not.toMatch(/leadRef|user_data|email|phone|gclid|value|transaction_id/);
});

it("fails closed on blocked storage, expiry or changed permission, without replay", async () => {
  const b = await browser("stats");
  const before = b.prepareDirectLead();
  b.set("ads:" + (Date.now()+90000)); b.syncDirectAds(); b.scripts[0].onload(); before();
  const pending = b.prepareDirectLead();
  b.set("no:" + (Date.now()+90000)); b.syncDirectAds(); pending();
  expect(b.fake.dataLayer.at(-1)?.[2]).toMatchObject({ad_storage:"denied",ad_user_data:"denied"});
  b.set("ads:" + (Date.now()+120000)); b.syncDirectAds(); pending();
  const expiry = b.prepareDirectLead(); b.set("ads:1"); expiry();
  b.fake.localStorage.getItem = () => { throw Error("storage"); };
  b.prepareDirectLead()(); b.syncDirectAds();
  expect(b.events()).toHaveLength(0); expect(b.scripts).toHaveLength(1);
});

it.each(["withdraw","expire","error","ok"])("rechecks before delayed script completion: %s", async state => {
  const b = await browser();
  b.syncDirectAds();
  const record = b.prepareDirectLead(); record(); record();
  expect(b.events()).toHaveLength(0);
  if (state === "withdraw") { b.set("no:1"); b.syncDirectAds(); }
  if (state === "expire") b.set("ads:1");
  if (state === "error") b.scripts[0].onerror();
  b.scripts[0].onload();
  expect(b.events()).toHaveLength(state === "ok" ? 1 : 0);
  if (state !== "ok") expect(JSON.stringify(b.fake.dataLayer)).not.toContain("ExampleClickId");
});

it("allows one validated Ads click identifier, discards all other query fields", async () => {
  const {adLanding} = await browser();
  const x = "Test_click_123456789012";
  for (const name of ["gclid","gbraid","wbraid"]) {
    expect(adLanding("?" + name + "=" + x + "&topic=private")).toBe("https://detectivepulse.com/?" + name + "=" + x);
  }
  for (const q of ["?gclid=123","?gclid="+x+"&gclid="+x,"?gclid="+x+"&wbraid="+x,"?gclid=123456789012345678901","?gclid=person%40example.org","?message=private"]) {
    expect(adLanding(q)).toBe("https://detectivepulse.com/");
  }
});

it("keeps the dispatch inside the server success and honeypot gates, independent of the old tag", () => {
  const s = readFileSync("src/components/marketing/lead-form.tsx","utf8");
  expect(s).toMatch(/prepareDirectLead\(\)[\s\S]*?await fetch[\s\S]*?acknowledgedLead\(res.ok, data, website\) && !measured.current[\s\S]*?measured.current = true;[\s\S]*?catch [^\n]+\n\s+try \{ recordDirect\(\); \} catch/);
  expect(s.match(/recordDirect\(\)/g)).toHaveLength(1);
});

it.each(["before", "pending", "blocked", "withdraw", "replace", "expired"])("bounded script recovery: %s", async scenario => {
  const b = await browser();
  const states: string[] = [];
  const stop = b.subscribeDirectAds(() => states.push(b.directAdsState()));
  b.syncDirectAds();
  const record = b.prepareDirectLead();
  const first = b.scripts[0];
  if (scenario !== "before") record();
  first.onerror();
  if (scenario === "before") {
    expect(b.directAdsState()).toBe("failed");
    b.syncDirectAds();
    expect(b.scripts).toHaveLength(1);
    record();
  }
  first.onload(); first.onerror(); record();
  expect(b.events()).toHaveLength(0);
  expect(b.scripts).toHaveLength(2);
  expect(b.scripts[1].src).toBe(first.src);
  expect(b.fake.dataLayer.filter(a => a[0] === "js")).toHaveLength(1);
  if (scenario === "withdraw" || scenario === "replace") {
    b.set("no:" + (Date.now()+30000)); b.syncDirectAds();
    expect(b.directAdsState()).toBe("off");
    if (scenario === "replace") { b.set("ads:" + (Date.now()+120000)); b.syncDirectAds(); }
  }
  if (scenario === "expired") b.set("ads:1");
  if (scenario === "blocked") b.scripts[1].onerror();
  b.scripts[1].onload(); b.scripts[1].onload(); b.scripts[1].onerror();
  b.syncDirectAds(); b.syncDirectAds(); record();
  const ok = scenario === "before" || scenario === "pending";
  expect(b.events()).toHaveLength(ok ? 1 : 0);
  expect(b.scripts).toHaveLength(2);
  expect(b.directAdsState()).toBe(ok || scenario === "replace" ? "loaded" : scenario === "blocked" ? "failed" : "off");
  expect(states.at(-1)).toBe(b.directAdsState());
  stop();
});

it("never retries a queued signal when consent changes before the load error", async () => {
  const b = await browser();
  b.syncDirectAds(); b.prepareDirectLead()();
  b.set("no:1"); b.scripts[0].onerror();
  expect(b.scripts).toHaveLength(1);
  expect(b.directAdsState()).toBe("off");
  b.syncDirectAds(); b.set("ads:" + (Date.now()+120000)); b.syncDirectAds();
  b.scripts[1].onload();
  expect(b.events()).toHaveLength(0);
});

it("preserves the original sanitized landing across routes for a single retry", async () => {
  const b = await browser();
  b.syncDirectAds();
  b.scripts[0].onerror();
  b.fake.location.search = "?message=private&gclid=DifferentClick1234567890";
  b.prepareDirectLead()();
  b.scripts[1].onload();
  const configs = b.fake.dataLayer.filter(a => a[0] === "config");
  expect(configs).toHaveLength(1);
  expect(configs[0][2]).toMatchObject({page_location:"https://detectivepulse.com/?gclid=ExampleClickId123456789"});
  expect(b.events()).toHaveLength(1);
  expect(JSON.stringify(b.fake.dataLayer)).not.toMatch(/private|DifferentClick/);
});

it("uses one data layer with GTM and preserves its existing entries and consent",async()=>{
  const b = await browser();
  const q = b.fake.dataLayer;
  const sentinel = {} as IArguments;
  q.push(sentinel);
  const {syncGoogleConsent} = await import("./measurement-consent");
  syncGoogleConsent(); b.syncDirectAds(); b.scripts[0].onload(); syncGoogleConsent();
  expect(b.fake.dataLayer).toBe(q);
  expect(q[0]).toBe(sentinel);
  expect(q.filter(a=>a[0]==="consent").map(a=>a[1])).toEqual(["default","update"]);
  expect(q.filter(a=>a[0]==="set").some(a=>"page_location" in a[1])).toBe(false);
  b.set("stats:"+(Date.now()+10000)); b.syncDirectAds();
  expect(q.at(-1)?.[2]).toMatchObject({analytics_storage:"granted",ad_storage:"denied"});
});
