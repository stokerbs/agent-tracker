"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Crosshair } from "lucide-react";
import { LangSwitch } from "@/components/marketing/lang-switch";
import { WeChatCta } from "@/components/marketing/zh/wechat-cta";
import { useMarketingLang } from "@/components/marketing/use-marketing-lang";
import { ZH_NAV } from "@/lib/marketing/zh/nav";
import { TH_NAV, EN_NAV, type NavLink } from "@/lib/marketing/nav";
import { CONTACT } from "@/lib/marketing/contact";

/**
 * Header navigation, switched by the marketing language in the URL. Every
 * language gets a Services dropdown (the six core service pages), the primary
 * links and the language switcher; Chinese additionally gets the WeChat CTA
 * (its primary conversion path). All hrefs are decoded, non-trailing-slash
 * paths so no click lands on a 308.
 */
export function SiteNav() {
  const lang = useMarketingLang();
  if (lang === "zh") return <ZhNav />;
  const nav = lang === "en" ? EN_NAV : TH_NAV;
  return (
    <nav aria-label={lang === "en" ? "Main navigation" : "เมนูหลัก"} className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted-foreground sm:gap-5">
      <ServicesDropdown label={lang === "en" ? "Services" : "บริการ"} items={[...nav.services, lang === "en" ? { href: "/en/for-law-firms", label: "For lawyers & law firms" } : { href: "/สำหรับทนายความ", label: "สำหรับทนายความ" }]} />
      {nav.primary.map((l, i) => (
        <Link key={l.href} href={l.href} className={`inline-flex min-h-11 items-center hover:text-foreground ${i < nav.primary.length - 1 ? "hidden xl:inline-flex" : ""}`}>
          {l.label}
        </Link>
      ))}
      <LangSwitch />
    </nav>
  );
}

/** Click-to-open dropdown (closes on outside click). Shared by all languages. */
function ServicesDropdown({ label, items }: { label: string; items: readonly NavLink[] | readonly { slug: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);
  return (
    <div ref={ref} className="relative" onKeyDown={(event) => {
      if (event.key === "Escape" && open) { setOpen(false); buttonRef.current?.focus(); }
    }} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
    }}>
      <button ref={buttonRef} type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={panelId} className="inline-flex min-h-11 items-center gap-1 hover:text-foreground">
        {label} <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id={panelId} className="absolute left-0 top-full z-50 mt-1.5 max-h-[70vh] w-56 overflow-y-auto rounded-lg border border-border/70 bg-card shadow-xl normal-case tracking-normal">
          {items.map((s) => {
            const href = "href" in s ? s.href : `/zh/${s.slug}`;
            return (
              <Link key={href} href={href} onClick={() => setOpen(false)} className="flex min-h-11 items-center px-3 py-2 text-sm hover:bg-muted hover:text-foreground">
                {s.label}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ZhNav() {
  return (
    <nav aria-label="主导航" className="flex items-center gap-2.5 text-sm text-muted-foreground sm:gap-4">
      <ServicesDropdown label="服务" items={[...ZH_NAV.services, { slug: "partners", label: "律师与事务所合作" }]} />
      <Link href="/zh/how-it-works" className="hidden hover:text-foreground md:inline">流程</Link>
      <Link href="/zh/pricing" className="hidden hover:text-foreground md:inline">收费</Link>
      <Link href="/zh/about" className="hidden hover:text-foreground lg:inline">关于</Link>
      <Link href="/zh/contact" className="inline-flex min-h-11 items-center hover:text-foreground">联系</Link>
      <span className="hidden sm:inline">
        <WeChatCta placement="header" variant="compact" />
      </span>
      <LangSwitch />
    </nav>
  );
}

/** Footer links by language: services + primary for crawl depth (all languages). */
export function SiteFooterLinks() {
  const lang = useMarketingLang();
  if (lang === "zh") {
    return (
      <div className="mt-2 space-y-2 text-[12px] text-muted-foreground">
        <nav className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          {ZH_NAV.services.map((s) => (
            <Link key={s.slug} href={`/zh/${s.slug}`} className="hover:text-primary">{s.label}</Link>
          ))}
        </nav>
        <nav className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          {ZH_NAV.locations.map((s) => (
            <Link key={s.slug} href={`/zh/${s.slug}`} className="hover:text-primary">{s.label}</Link>
          ))}
        </nav>
        <nav className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-wider">
          {ZH_NAV.primary.map((s) => (
            <Link key={s.slug} href={`/zh/${s.slug}`} className="hover:text-primary">{s.label}</Link>
          ))}
          <Link href="/zh/privacy" className="hover:text-primary">隐私声明</Link>
        </nav>
      </div>
    );
  }
  const nav = lang === "en" ? EN_NAV : TH_NAV;
  return (
    <div className="mt-2 space-y-2 text-[12px] text-muted-foreground">
      <nav aria-label={lang === "en" ? "Services" : "บริการ"} className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        {nav.services.map((s) => (
          <Link key={s.href} href={s.href} className="hover:text-primary">{s.label}</Link>
        ))}
      </nav>
      <nav className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-wider">
        {[...nav.primary.filter((l) => !nav.footer.some((f) => f.href === l.href)), ...nav.footer].map((l) => (
          <Link key={l.href} href={l.href} className="hover:text-primary">{l.label}</Link>
        ))}
      </nav>
    </div>
  );
}

/** Brand navigation follows the URL language in both SSR and client navigation. */
export function SiteBrand() {
  const lang = useMarketingLang();
  const href = lang === "th" ? "/" : `/${lang}`;
  const label = { th: "Detective Pulse หน้าแรก", en: "Detective Pulse home", zh: "Detective Pulse 首页" }[lang];
  return (
    <Link href={href} aria-label={label} className="group flex min-h-11 shrink-0 items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary transition-colors group-hover:border-primary/70">
        <Crosshair className="h-5 w-5" aria-hidden />
      </span>
      <span className="hidden font-serif text-lg font-bold tracking-tight sm:inline">
        Detective<span className="text-primary">Pulse</span>
      </span>
    </Link>
  );
}

export function SiteServiceDescriptor() {
  const lang = useMarketingLang();
  return <span>{{ th: "บริการสืบสวนและตรวจสอบ", en: "Investigation & verification", zh: "调查与核实服务" }[lang]}</span>;
}

export function SiteFooterBranding({ year }: { year: number }) {
  const lang = useMarketingLang();
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      © {year} · {lang === "zh" ? "始于" : lang === "en" ? "Since" : "ตั้งแต่ปี"} {CONTACT.foundingYear} · { { th: "นักสืบเอกชนมืออาชีพ", en: "Professional private investigation", zh: "专业私人调查服务" }[lang] }
    </p>
  );
}

export function SiteFooterPrivacy() {
  const lang = useMarketingLang();
  return <p className="text-xs text-primary/80">{{ th: "ปรึกษาเบื้องต้นโดยไม่ต้องส่งเอกสารส่วนบุคคล", en: "Start with a brief outline; keep personal documents private.", zh: "首次咨询只需简述目的，请勿发送私人文件。" }[lang]}</p>;
}
