import { isMarketingHost } from "./host";
import { googleConsentState, MEASUREMENT_CONSENT_KEY, readMeasurementChoice } from "./measurement-consent";

// Public Google Ads tag destination. Never use an inquiry ID or contact data.
const id = "AW-18632698154";
const destination = id + "/kmL2CI77qM0dEKrS4bRF";
const home = "https://detectivepulse.com/";
type AdsWindow = Window & { dpAdsLayer?: IArguments[] };
let active: string | null = null;
let ready = false;
let pending = 0;
let landing = home;
let script: HTMLScriptElement | null = null;

function permission(): string | null {
  try {
    if (typeof window === "undefined" || window.top !== window ||
        window.location.protocol !== "https:" || !isMarketingHost(window.location.host) ||
        readMeasurementChoice() !== "ads") return null;
    const value = window.localStorage.getItem(MEASUREMENT_CONSENT_KEY);
    return value && /^ads:\d+$/.test(value) && Number(value.slice(4)) > Date.now() ? value : null;
  } catch { return null; }
}

export function adLanding(search: string) {
  const q = new URLSearchParams(search);
  const ids = ["gclid", "gbraid", "wbraid"].filter(k => q.has(k));
  if (ids.length !== 1) return home;
  const values = q.getAll(ids[0]);
  if (values.length !== 1 || !/^[A-Za-z0-9_-]{20,256}$/.test(values[0]) || /^\d+$/.test(values[0])) return home;
  return home + "?" + ids[0] + "=" + values[0];
}

function tag(...args: unknown[]) {
  const w = window as AdsWindow;
  if (args.length) (w.dpAdsLayer ??= []).push(arguments);
}

const privacy = {
  page_referrer: "", page_title: "Detective Pulse", page_location: home,
  allow_ad_personalization_signals: false, allow_google_signals: false,
  allow_enhanced_conversions: false, send_page_view: false,
};

function emit() {
  if (active && active === permission()) tag("event", "conversion", { ...privacy, send_to: destination });
}

function configure() {
  if (!active || active !== permission()) { pending = 0; return; }
  tag("consent", "update", googleConsentState("ads"));
  tag("config", id, { ...privacy, page_location: landing });
  landing = home;
  const count = pending;
  pending = 0;
  for (let i = 0; i < count; i++) emit();
}

// Only load after explicit advertising consent. Keep any pending count local
// until the script is ready. No click ID or event is queued across revocation.
export function syncDirectAds() {
  const current = permission();
  if (current === active) return;
  try {
    if (active) {
      active = null;
      pending = 0;
      landing = home;
      if (ready) tag("consent", "update", googleConsentState(null));
    }
    if (!current) return;
    active = current;
    landing = adLanding(window.location.search);
    if (ready) { configure(); return; }
    if (script) return;
    const el = document.createElement("script");
    el.async = true;
    el.referrerPolicy = "no-referrer";
    el.src = "https://www.googletagmanager.com/gtag/js?id=" + id + "&l=dpAdsLayer";
    tag("consent", "default", googleConsentState(null));
    tag("set", privacy);
    tag("js", new Date());
    el.onload = () => {
      if (el !== script) return;
      ready = true;
      configure();
    };
    el.onerror = () => {
      if (el !== script) return;
      script = null;
      active = null;
      landing = home;
      pending = 0;
      el.remove();
    };
    script = el;
    document.head.appendChild(el);
  } catch {
    if (!ready) script = null;
    active = null;
    pending = 0;
    landing = home;
  }
}

// Capture before the request. No replay on a later opt-in and no measurement
// across changes to the consent record while the request was in flight.
export function prepareDirectLead() {
  const initial = permission();
  let used = false;
  return () => {
    if (used) return;
    used = true;
    if (!initial || initial !== permission()) return;
    syncDirectAds();
    if (active !== initial) return;
    if (ready) emit();
    else pending++;
  };
}
