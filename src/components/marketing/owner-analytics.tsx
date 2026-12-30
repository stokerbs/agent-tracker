"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { isMarketingHost } from "@/lib/marketing/host";
import { marketingLanguageForPath } from "@/lib/marketing/document-language";
import { isBusinessPhone, recordPhoneIntent } from "@/lib/marketing/phone-click";
import { channelForHref } from "@/lib/marketing/contact-channel";
import { MEASUREMENT_CONSENT_EVENT, readMeasurementChoice, setMeasurementPreferenceFailure, syncGoogleConsent } from "@/lib/marketing/measurement-consent";
import { directAdsState, subscribeDirectAds, syncDirectAds } from "@/lib/marketing/direct-ads";
import { captureAttribution } from "@/lib/marketing/attribution";

const id = "G-WKWQML3W09";
const key = "dp-site-analytics-v1";
const duration = 180 * 86400;
const copy = {
  th: {
    tagStatus: { off: "การวัดผลโฆษณาปิดอยู่", loading: "กำลังโหลดแท็กโฆษณา", loaded: "โหลดแท็กโฆษณาแล้ว", failed: "โหลดแท็กโฆษณาไม่สำเร็จ" },
    ask: "ให้ Detective Pulse ใช้คุกกี้ Google Analytics เพิ่มเติมเพื่อวัดการเข้าชม การกดติดต่อ และการส่งคำขอสำเร็จไหม",
    stats: "เฉพาะสถิติ", ads: "สถิติและวัดผลโฆษณา",
    scope: "หากเลือกวัดผลโฆษณา Google Ads จะใช้คุกกี้ รหัสคลิก และสัญญาณเมื่อส่งคำขอสำเร็จ เมื่อกดโทร เราเก็บรหัสคลิกและข้อมูลแคมเปญไว้ 30 วัน โดยไม่เก็บเบอร์ผู้โทร สัญญาณนี้ไม่มีชื่อ ข้อมูลติดต่อ หรือข้อความที่กรอก และไม่ใช้เพื่อโฆษณาเฉพาะบุคคล ปฏิเสธแล้วยังส่งฟอร์มได้ เปลี่ยนตัวเลือกได้ที่ท้ายหน้า",
    no: "ปฏิเสธ", settings: "ตั้งค่าการวัดผลเพิ่มเติม", privacy: "ความเป็นส่วนตัว",
  },
  en: {
    tagStatus: { off: "Ad measurement off", loading: "Loading ad tag", loaded: "Ad tag loaded", failed: "Ad tag failed to load" },
    ask: "Allow additional Google Analytics cookies to measure visits, contact clicks and successful requests?",
    stats: "Analytics only", ads: "Analytics and ad measurement",
    scope: "With ad measurement, Google Ads uses cookies, click IDs and a signal when a request succeeds. For phone taps we keep click IDs and campaign data for 30 days without a caller number. This signal contains no name, contact details or message and is not used for personalized ads. You can decline and still submit the form. Change your choice in the footer.",
    no: "Decline", settings: "Additional analytics settings", privacy: "Privacy",
  },
  "zh-CN": {
    tagStatus: { off: "广告衡量已关闭", loading: "正在加载广告代码", loaded: "广告代码已加载", failed: "广告代码加载失败" },
    ask: "是否允许使用额外的 Google Analytics Cookie 来统计访问、联系点击和成功提交的咨询？",
    stats: "仅统计", ads: "统计及广告效果衡量",
    scope: "若选择衡量广告效果，Google Ads 将使用 Cookie、点击标识符和提交成功的信号。此点击电话时，我们保留点击标识符和广告活动数据30天，不记录来电号码。信号不含姓名、联系方式或咨询内容，也不用于个性化广告。拒绝后仍可提交表单。您可在页脚更改选择。",
    no: "拒绝", settings: "额外的网站分析设置", privacy: "隐私政策",
  },
};

// Existing analytics-only choices never grant either additional permission.
type Choice = "yes" | "no" | "stats" | "ads";
// A failed preference write must not reactivate a stale opt-in on this page.
let localOnly: Choice | null = null;

function readChoice(): Choice | null {
  return localOnly ?? readMeasurementChoice();
}

// The legacy container has its own click listeners and lead events. Use a
// separate blank document so automatic form/link measurement can't observe
// page inputs or replay that data layer. No additional tags before opt-in.
function startMeasurement(choice: Exclude<Choice, "no">) {
  const ads = choice === "ads";
  // Never inspect arbitrary query values or recover earlier identifiers from storage.
  // Keep a single well-formed click parameter on the initial consented page view.
  function landingSuffix() {
    if (!ads) return "";
    const query = new URLSearchParams(location.search);
    const names = ["gclid", "gbraid", "wbraid"].filter(k => query.has(k));
    if (names.length !== 1) return "";
    const [name] = names;
    const values = query.getAll(name);
    if (values.length !== 1 || !/^[A-Za-z0-9_-]{20,256}$/.test(values[0]) || /^\d+$/.test(values[0])) return "";
    return "?" + name + "=" + values[0];
  }
  const frame = document.createElement("iframe");
  // Keep a nonzero viewport so GA4 does not auto-record a full scroll at load.
  frame.width = "1";
  frame.height = "1";
  frame.tabIndex = -1;
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;border:0";
  frame.title = "Detective Pulse Analytics";
  frame.referrerPolicy = "no-referrer";
  const queue: IArguments[] = [];
  function tag(...args: unknown[]) {
    // Google expects an arguments object, not an array.
    if (args.length) queue.push(arguments);
  }
  tag("consent", "default", {
    analytics_storage: "granted", ad_storage: ads ? "granted" : "denied",
    ad_user_data: ads ? "granted" : "denied", ad_personalization: "denied",
  });
  tag("set", {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    cookie_prefix: ads ? "dpownerads" : "dpowner", cookie_domain: "none", cookie_expires: duration, cookie_update: false,
    page_location: "https://detectivepulse.com/", page_referrer: "", page_title: "Detective Pulse",
  });
  tag("js", new Date());
  tag("config", id, {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    page_location: "https://detectivepulse.com/" + landingSuffix(),
    page_title: "Detective Pulse", page_referrer: "",
  });

  // Version the empty document too: a React bundle upgrade does not guarantee a fresh frame policy.
  const frameUrl = new URL(ads ? "/dp-insights-ads.html?v=20261228" : "/dp-insights.html?v=20261228", location.origin).href;
  frame.dataset.dpGa4Status = "waiting-for-document";
  let initialized = false;
  let retryTag: (() => void) | undefined;
  let importantEvent = false;
  function flushImportantEvent() {
    importantEvent = true;
    retryTag?.();
  }
  function initializeFrame() {
    if (!frame.isConnected || initialized || readChoice() !== choice) return;
    const target = frame.contentWindow as (Window & { dataLayer?: IArguments[] }) | null;
    const doc = frame.contentDocument;
    // An initial about:blank load must not consume the real document's listener.
    if (!target || !doc || doc.URL !== frameUrl || !doc.head) {
      frame.dataset.dpGa4Status = "document-not-ready";
      return;
    }
    initialized = true;
    frame.removeEventListener("load", initializeFrame);
    target.dataLayer = queue;
    // Inspect transport only in Google Tag Assistant sessions after opt-in.
    // Keep categorical states in the local DOM; do not store or forward URLs, IDs, or payloads.
    if (new URLSearchParams(location.search).has("gtm_debug")) {
      frame.dataset.dpGa4Transport = "not-observed";
      const isCollector = (value: string) => {
        try {
          const url = new URL(value);
          return url.protocol === "https:" &&
            /(^|\.)(google-analytics\.com|analytics\.google\.com)$/.test(url.hostname) &&
            /\/collect$/.test(url.pathname);
        } catch { return false; }
      };
      doc.addEventListener("securitypolicyviolation", (event) => {
        if (frame.isConnected && isCollector(event.blockedURI)) {
          const directive = event.effectiveDirective;
          const onlyKnown = /^(connect-src|img-src|frame-src|child-src|script-src|script-src-elem|worker-src|default-src|form-action)$/;
          frame.dataset.dpGa4CspDirective = onlyKnown.test(directive) ? directive : "other";
          // Origin only, never the request path, query, policy text, or payload.
          frame.dataset.dpGa4CspHost = new URL(event.blockedURI).hostname;
          frame.dataset.dpGa4CspSource = event.originalPolicy.includes("frame-ancestors 'self'") &&
            event.originalPolicy.includes("form-action 'none'") ? "measurement-frame" : "other-policy";
          frame.dataset.dpGa4CspMode = event.disposition === "report" ? "report-only" : "enforced";
          const policyConnect = event.originalPolicy.split(";").find((part) => part.trimStart().startsWith("connect-src "));
          frame.dataset.dpGa4CspCollectorRule = policyConnect?.trim().split(/\s+/).includes("https://analytics.google.com") ? "has-analytics-apex" : "missing-analytics-apex";
          if (event.disposition !== "report") frame.dataset.dpGa4Transport = "blocked-by-csp";
        }
      });
      try {
        const Observer = (target as Window & typeof globalThis).PerformanceObserver;
        const observer = new Observer((list) => {
          if (!frame.isConnected) { observer.disconnect(); return; }
          for (const entry of list.getEntries()) {
            if (!isCollector(entry.name)) continue;
            const status = (entry as PerformanceResourceTiming).responseStatus;
            frame.dataset.dpGa4Transport = status >= 200 && status < 300
              ? "http-success" : status >= 400 ? "http-error" : "request-observed";
          }
        });
        observer.observe({ type: "resource", buffered: true });
      } catch { frame.dataset.dpGa4Transport = "timing-unavailable"; }
    }
    // Retry only a failed script load with an already queued conversion.
    // Never replay an event, page view, form request or acknowledged hit.
    const install = (retry: boolean) => {
      retryTag = undefined;
      if (!frame.isConnected || readChoice() !== choice) return;
      const script = doc.createElement("script");
      script.async = true;
      script.referrerPolicy = "no-referrer";
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
      frame.dataset.dpGa4Status = "loading-tag";
      script.onload = () => { if (frame.isConnected) frame.dataset.dpGa4Status = "tag-loaded"; };
      script.onerror = () => {
        if (!frame.isConnected || readChoice() !== choice) return;
        frame.dataset.dpGa4Status = "tag-failed";
        script.remove();
        if (retry) return;
        retryTag = () => install(true);
        if (importantEvent) retryTag();
      };
      doc.head.appendChild(script);
    };
    install(false);
  }
  frame.addEventListener("load", initializeFrame);
  frame.src = frameUrl;
  document.body.appendChild(frame);

  let last = "";
  let initial = true;
  function page() {
    const path = location.pathname;
    const lang = marketingLanguageForPath(path);
    const prefix = lang === "th" ? "" : lang === "en" ? "/en" : "/zh";
    const section = path === (prefix || "/") ? "home" :
      /^\/(?:en\/|zh\/)?articles(?:\/|$)/.test(path) ? "articles" : "marketing";
    return {
      send_to: id, site_language: lang, page_group: section,
      page_title: "Detective Pulse", page_referrer: "",
      page_location: "https://detectivepulse.com" + (prefix || "/"),
    };
  }
  function click(event: MouseEvent) {
    if (readChoice() !== choice || !event.isTrusted || !(event.target instanceof Element)) return;
    const anchor = event.target.closest("a[href]");
    const channel = channelForHref(anchor?.getAttribute("href"));
    // Use the existing imported secondary event directly. Do not also emit
    // contact_click for phone: a GA4 create-event rule could count it twice.
    if (channel === "phone") {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
          !isBusinessPhone(anchor?.getAttribute("href")?.trim() ?? "")) return;
      if (recordPhoneIntent(marketingLanguageForPath(location.pathname))) {
        tag("event", "dp_phone_click", { ...page(), channel, transport_type: "beacon" });
        flushImportantEvent();
      }
      return;
    }
    if (channel) tag("event", "contact_click", { ...page(), channel });
  }
  function confirmed() {
    if (choice !== "yes" && readChoice() === choice) {
      tag("event", "generate_lead", { ...page(), transport_type: "beacon" });
      flushImportantEvent();
    }
  }
  document.addEventListener("dp-owner-lead-confirmed", confirmed);
  document.addEventListener("click", click, true);
  return {
    view() {
      if (readChoice() !== choice || last === location.pathname) return;
      last = location.pathname;
      const params = page();
      if (initial) params.page_location += landingSuffix();
      initial = false;
      tag("event", "page_view", params);
    },
    stop() {
      document.removeEventListener("dp-owner-lead-confirmed", confirmed);
      document.removeEventListener("click", click, true);
      if (frame.contentDocument && frame.contentWindow) Reflect.set(frame.contentWindow, "ga-disable-" + id, true);
      frame.remove();
    },
  };
}

export function OwnerAnalytics() {
  const path = usePathname() || "/";
  const lang = marketingLanguageForPath(path);
  const t = copy[lang];
  const [enabled, setEnabled] = useState(false);
  const [footer, setFooter] = useState<HTMLElement | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const tagStatus = useSyncExternalStore(subscribeDirectAds, directAdsState, directAdsState);
  const [edit, setEdit] = useState(false);
  const measurement = useRef<ReturnType<typeof startMeasurement>>(undefined);

  useEffect(() => {
    if (window.top !== window || !isMarketingHost(location.host) || location.protocol !== "https:") return;
    setEnabled(true);
    const sync = (event?: Event) => {
      if (event instanceof StorageEvent && event.key !== key && event.key !== null) return;
      syncGoogleConsent();
      syncDirectAds();
      setChoice(readChoice());
      captureAttribution();
    };
    sync();
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", sync);
    const expiry = window.setInterval(sync, 60_000);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("visibilitychange", sync);
      window.clearInterval(expiry);
    };
  }, []);

  // The footer may arrive after hydration or be replaced on a language change.
  // Only placement of the settings button depends on it.
  useEffect(() => {
    if (!enabled) return;
    const locate = () => document.getElementById("dp-analytics-settings");
    const current = locate();
    setFooter(current);
    if (current) return;
    const observer = new MutationObserver(() => {
      const node = locate();
      if (node) { setFooter(node); observer.disconnect(); }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const limit = window.setTimeout(() => observer.disconnect(), 15000);
    return () => { observer.disconnect(); window.clearTimeout(limit); };
  }, [enabled, path]);
  useEffect(() => {
    if (!enabled || !choice || choice === "no") return;
    const meter = startMeasurement(choice);
    measurement.current = meter;
    return () => { measurement.current = undefined; meter?.stop(); };
  }, [enabled, choice]);
  useEffect(() => {
    if (choice && choice !== "no") {
      captureAttribution();
      measurement.current?.view();
    }
  }, [choice, enabled, path]);

  if (!enabled) return null;
  function choose(value: Choice) {
    try {
      localStorage.setItem(key, value + ":" + (Date.now() + duration * 1000));
      localOnly = null;
    } catch {
      localOnly = "no";
      try { localStorage.removeItem(key); } catch { /* Current document takes precedence. */ }
    }
    setMeasurementPreferenceFailure(localOnly === "no");
    syncGoogleConsent();
    syncDirectAds();
    setChoice(localOnly ?? value);
    // Apply the same choice to the preserved agency container immediately, and
    // drop saved attribution on refusal/downgrade before any later submission.
    captureAttribution();
    document.dispatchEvent(new Event(MEASUREMENT_CONSENT_EVENT));
    setEdit(false);
  }
  const form = (
    <section aria-label={t.settings} className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-left text-sm">
      <div className="min-w-0 flex-1 basis-72">
        <p>{t.ask}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {t.scope}{" "}
          <a href={(lang === "th" ? "" : lang === "en" ? "/en" : "/zh") + "/privacy"} className="underline">{t.privacy}</a>
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {(["no", "stats", "ads"] as const).map(value => (
          <button type="button" key={value} onClick={() => choose(value)} aria-pressed={choice === value}
            className="min-h-11 rounded-lg border border-border px-4 font-medium hover:bg-muted aria-pressed:bg-muted">
            {t[value]}
          </button>
        ))}
      </div>
    </section>
  );
  if (!choice) return <div className="border-b border-border/50 print:hidden">{form}</div>;
  const settings = edit ? form : (
    <div className="flex flex-wrap items-center justify-center gap-x-3 text-xs">
      <span role="status">{t.tagStatus[choice === "ads" ? tagStatus : "off"]}</span>
      <button type="button" className="min-h-11 underline" onClick={() => setEdit(true)}>{t.settings}</button>
    </div>
  );
  return footer?.isConnected ? createPortal(settings, footer) : settings;
}
