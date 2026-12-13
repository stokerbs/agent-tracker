"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { isMarketingHost } from "@/lib/marketing/host";
import { marketingLanguageForPath } from "@/lib/marketing/document-language";
import { channelForHref } from "@/lib/marketing/contact-channel";

const id = "G-WKWQML3W09";
const key = "dp-site-analytics-v1";
const duration = 180 * 86400;
const copy = {
  th: {
    ask: "ให้ Detective Pulse ใช้คุกกี้ Google Analytics เพิ่มเติมเพื่อวัดการเข้าชมและการกดปุ่มติดต่อไหม",
    scope: "ตัวเลือกนี้มีผลเฉพาะการวัดผลเพิ่มเติม เปลี่ยนได้ที่ท้ายหน้า",
    yes: "อนุญาต", no: "ปฏิเสธ", settings: "ตั้งค่าการวัดผลเพิ่มเติม", privacy: "ความเป็นส่วนตัว",
  },
  en: {
    ask: "Allow Detective Pulse to use additional Google Analytics cookies to measure visits and contact clicks?",
    scope: "This choice only covers the additional analytics. Change it in the footer.",
    yes: "Allow", no: "Decline", settings: "Additional analytics settings", privacy: "Privacy",
  },
  "zh-CN": {
    ask: "是否允许 Detective Pulse 使用额外的 Google Analytics Cookie 来统计访问量和联系按钮的点击次数？",
    scope: "此选项仅适用于额外的网站分析。您可在页脚更改设置。",
    yes: "允许", no: "拒绝", settings: "额外的网站分析设置", privacy: "隐私政策",
  },
};

type Choice = "yes" | "no";
// A failed preference write must not reactivate a stale opt-in on this page.
let declinedInMemory = false;

function readChoice(): Choice | null {
  if (declinedInMemory) return "no";
  try {
    const [value, until] = (localStorage.getItem(key) ?? "").split(":");
    if ((value === "yes" || value === "no") && Number(until) > Date.now()) return value;
  } catch { /* Blocked storage means no prior permission. */ }
  return null;
}

// The legacy container has its own click listeners and lead events. Use a
// separate blank document so automatic form/link measurement can't observe
// page inputs or replay that data layer. No additional tags before opt-in.
function startMeasurement() {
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
    analytics_storage: "granted", ad_storage: "denied",
    ad_user_data: "denied", ad_personalization: "denied",
  });
  tag("set", {
    send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    cookie_prefix: "dpowner", cookie_domain: "none", cookie_expires: duration, cookie_update: false,
    page_location: "https://detectivepulse.com/", page_referrer: "", page_title: "Detective Pulse",
  });
  tag("js", new Date());

  frame.addEventListener("load", () => {
    const target = frame.contentWindow as (Window & { dataLayer?: IArguments[] }) | null;
    if (!frame.isConnected || !target || frame.contentDocument?.URL !== frame.src) return;
    target.dataLayer = queue;
    const script = target.document.createElement("script");
    script.async = true;
    script.referrerPolicy = "no-referrer";
    script.src = "https://www.googletagmanager.com/gtm.js?id=" + id;
    target.document.head.appendChild(script);
  }, { once: true });
  frame.src = "/dp-insights.html";
  document.body.appendChild(frame);

  let last = "";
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
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    const anchor = event.target.closest("a[href]");
    const channel = channelForHref(anchor?.getAttribute("href"));
    if (channel) tag("event", "contact_click", { ...page(), channel });
  }
  document.addEventListener("click", click, true);
  return {
    view() {
      if (last === location.pathname) return;
      last = location.pathname;
      tag("event", "page_view", page());
    },
    stop() {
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
  const [footer, setFooter] = useState<HTMLElement | null>(null);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [edit, setEdit] = useState(false);
  const measurement = useRef<ReturnType<typeof startMeasurement>>(undefined);

  useEffect(() => {
    if (!isMarketingHost(location.host) || location.protocol !== "https:") return;
    setFooter(document.getElementById("dp-analytics-settings"));
    const sync = (event?: Event) => {
      if (event instanceof StorageEvent && event.key !== key && event.key !== null) return;
      setChoice(readChoice());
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

  useEffect(() => {
    if (!footer || choice !== "yes") return;
    const meter = startMeasurement();
    measurement.current = meter;
    return () => { measurement.current = undefined; meter?.stop(); };
  }, [footer, choice]);
  useEffect(() => {
    if (choice === "yes") measurement.current?.view();
  }, [choice, footer, path]);

  if (!footer) return null;
  function choose(value: Choice) {
    try {
      localStorage.setItem(key, value + ":" + (Date.now() + duration * 1000));
      declinedInMemory = false;
    } catch {
      declinedInMemory = value === "no";
      // If the store is full, still try to remove an obsolete permission.
      if (declinedInMemory) {
        try { localStorage.removeItem(key); } catch { /* Keep the in-memory refusal. */ }
      }
    }
    setChoice(value);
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
      <div className="flex gap-2">
        {(["no", "yes"] as const).map(value => (
          <button type="button" key={value} onClick={() => choose(value)} aria-pressed={choice === value}
            className="min-h-11 rounded-lg border border-border px-4 font-medium hover:bg-muted aria-pressed:bg-muted">
            {t[value]}
          </button>
        ))}
      </div>
    </section>
  );
  if (!choice) return <div className="border-b border-border/50 print:hidden">{form}</div>;
  return createPortal(edit ? form : (
    <button type="button" className="min-h-11 text-xs underline" onClick={() => setEdit(true)}>{t.settings}</button>
  ), footer);
}
