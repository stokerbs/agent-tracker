"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, ChevronDown, Crosshair, Menu, X } from "lucide-react";
import { LangSwitch } from "@/components/marketing/lang-switch";
import { WeChatCta } from "@/components/marketing/zh/wechat-cta";
import { useMarketingLang } from "@/components/marketing/use-marketing-lang";
import { ZH_NAV } from "@/lib/marketing/zh/nav";
import { TH_NAV, EN_NAV, type NavLink } from "@/lib/marketing/nav";
import { CONTACT } from "@/lib/marketing/contact";
import { TrackedLink } from "@/components/marketing/tracked-link";
import { LineIcon, WhatsAppIcon } from "@/components/marketing/brand-icons";

/**
 * Header navigation, switched by the marketing language in the URL. Every
 * language gets a Services dropdown (the six core service pages), the primary
 * links and the language switcher; Chinese additionally gets the WeChat CTA
 * (its primary conversion path). All hrefs are decoded, non-trailing-slash
 * paths so no click lands on a 308.
 */
function LegacySiteNav() {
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

/** Editorial navigation is an opt-in presentation; existing destinations stay intact. */
export function SiteNav() {
  return <><div className="dp-legacy-navigation"><LegacySiteNav /></div><EditorialNavigation /></>;
}

function EditorialNavigation() {
  const lang = useMarketingLang();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const th = lang === "th";
  const zh = lang === "zh";
  const nav = th ? TH_NAV : EN_NAV;
  const services: NavLink[] = zh
    ? [...ZH_NAV.services, { slug: "partners", label: "律师与事务所合作" }].map(x => ({ href: `/zh/${x.slug}`, label: x.label }))
    : [...nav.services, { href: th ? "/สำหรับทนายความ" : "/en/for-law-firms", label: th ? "สำหรับทนายความ" : "For lawyers & law firms" }];
  const primary: NavLink[] = zh ? ZH_NAV.primary.map(x => ({ href: `/zh/${x.slug}`, label: x.label })) : [...nav.primary];
  const articleHref = zh ? "/zh/articles" : th ? "/articles" : "/en/articles";
  if (!primary.some(x => x.href === articleHref)) primary.push({ href: articleHref, label: zh ? "文章" : th ? "บทความ" : "Articles" });
  const contactHref = th ? "/ติดต่อนักสืบ" : `/${lang}/contact`;
  const cta = th ? "ปรึกษาเบื้องต้น" : zh ? "初步咨询" : "Initial consultation";
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  return <div className="dp-editorial-navigation relative" ref={ref} onKeyDown={event => {
    if (event.key === "Escape" && open) { setOpen(false); button.current?.focus(); }
  }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false); }}>
    <nav className="dp-editorial-desktop-nav" aria-label={th ? "เมนูหลัก" : zh ? "主导航" : "Main navigation"}>
      <ServicesDropdown label={th ? "บริการ" : zh ? "服务" : "Services"} items={services} />
      {primary.filter(x => x.href !== contactHref).slice(0, 5).map(x => <Link key={x.href} href={x.href} prefetch={false}>{x.label}</Link>)}
    </nav>
    <LangSwitch />
    <Link href={contactHref} prefetch={false} className="dp-editorial-header-cta">{cta}<ArrowRight className="ml-2 h-3.5 w-3.5" aria-hidden /></Link>
    <button type="button" className="dp-editorial-menu-button" ref={button} aria-label={th ? "เมนู" : zh ? "菜单" : "Menu"} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(v => !v)}>
      {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
    </button>
    {open && <nav id={panelId} className="dp-editorial-mobile-menu" aria-label={th ? "เมนูเว็บไซต์" : zh ? "网站菜单" : "Website menu"}>
      {primary.map(x => <Link key={x.href} href={x.href} prefetch={false} onClick={() => setOpen(false)}>{x.label}</Link>)}
      <p className="dp-editorial-menu-caption">{th ? "บริการของเรา" : zh ? "调查服务" : "Our services"}</p>
      {services.map(x => <Link key={x.href} href={x.href} prefetch={false} onClick={() => setOpen(false)}>{x.label}</Link>)}
      <Link href={contactHref} className="dp-editorial-primary" onClick={() => setOpen(false)}>{cta}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
    </nav>}
  </div>;
}

export function EditorialContactDock() {
  const lang = useMarketingLang();
  const href = lang === "th" ? "/ติดต่อนักสืบ#contact" : lang === "zh" ? "/zh/contact#intake" : "/en/contact#contact";
  return <nav className="dp-editorial-dock print:hidden" aria-label={lang === "th" ? "ช่องทางปรึกษาด่วน" : lang === "zh" ? "快捷咨询" : "Quick consultation"}>
    {lang === "zh" ? <WeChatCta placement="sticky" variant="secondary" label="微信咨询" className="dp-editorial-secondary" /> : <TrackedLink href={lang === "th" ? CONTACT.lineUrl : CONTACT.whatsappUrl} placement="sticky" className="dp-editorial-secondary">
      {lang === "th" ? <LineIcon aria-hidden /> : <WhatsAppIcon aria-hidden />}{lang === "th" ? "LINE" : "WhatsApp"}
    </TrackedLink>}
    <Link href={href} prefetch={false} className="dp-editorial-primary">{lang === "th" ? "ปรึกษาเบื้องต้น" : lang === "zh" ? "初步咨询" : "Initial consultation"}<ArrowRight aria-hidden /></Link>
  </nav>;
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
    <Link href={href} aria-label={label} className="dp-site-brand group flex min-h-11 shrink-0 items-center gap-2.5">
      <Image src="/marketing/logo.png" width={402} height={111} sizes="(max-width:640px) 160px, 196px" alt="Detective Pulse" className="dp-editorial-brand-image" />
      <span className="dp-legacy-brand flex h-9 w-9 items-center justify-center rounded-md border border-primary/40 bg-primary/10 text-primary transition-colors group-hover:border-primary/70">
        <Crosshair className="h-5 w-5" aria-hidden />
      </span>
      <span className="dp-legacy-brand hidden font-serif text-lg font-bold tracking-tight sm:inline">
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
