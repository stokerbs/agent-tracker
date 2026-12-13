import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Mail, PhoneCall, ArrowDown } from "lucide-react";
import { Breadcrumb } from "@/components/marketing/breadcrumb";
import { LeadForm } from "@/components/marketing/lead-form";
import { TrackedLink } from "@/components/marketing/tracked-link";
import { WeChatCta } from "@/components/marketing/zh/wechat-cta";
import { LineIcon, WhatsAppIcon } from "@/components/marketing/brand-icons";
import { mdComponents } from "@/components/marketing/markdown";
import { CONTACT } from "@/lib/marketing/contact";
import type { MarketingPage } from "@/lib/marketing/content";

const COPY = {
  th: {
    home: "หน้าแรก", intro: "ปรึกษาเบื้องต้นฟรี เลือกช่องทางที่สะดวก หรือขอให้เราติดต่อกลับ เริ่มจากเป้าหมายสั้น ๆ โดยไม่ต้องส่งชื่อบุคคลอื่น รูปถ่าย หรือเอกสารส่วนตัว",
    call: "โทร", email: "อีเมล", form: "ขอให้ติดต่อกลับ", heading: "ขอคำปรึกษาเบื้องต้น", details: "ข้อมูลการติดต่อเพิ่มเติม",
  },
  en: {
    home: "Home", intro: "Start with a free initial consultation. Choose a channel or request a callback. A brief objective is enough; please omit other people's names, photographs and private documents.",
    call: "Call", email: "Email", form: "Request a callback", heading: "Request a private consultation", details: "More contact information",
  },
} as const;

/** Contact intent takes priority over the legacy article-style presentation. */
export function ContactPage({ page, lang }: { page: MarketingPage; lang: "th" | "en" }) {
  const t = COPY[lang];
  const optionClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium hover:border-primary/60 hover:text-primary";
  return <>
    <section className="dp-hero border-b border-border/60">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Breadcrumb items={[{ name: t.home, href: lang === "en" ? "/en" : "/" }, { name: page.title }]} />
        <h1 className="mt-6 max-w-3xl font-serif text-3xl font-bold leading-relaxed sm:text-4xl">{page.title}</h1>
        <p className="mt-4 max-w-3xl leading-relaxed text-muted-foreground">{t.intro}</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <TrackedLink href={lang === "th" ? CONTACT.lineUrl : CONTACT.whatsappUrl} placement="hero" className={`${optionClass} ${lang === "th" ? "!border-[#048739] !bg-[#048739]" : "!border-[#178741] !bg-[#178741]"} !text-white`}>
            {lang === "th" ? <LineIcon aria-hidden className="h-5 w-5" /> : <WhatsAppIcon aria-hidden className="h-5 w-5" />}{lang === "th" ? "LINE" : "WhatsApp"}
          </TrackedLink>
          <TrackedLink href={CONTACT.phoneTel} placement="hero" className={optionClass}><PhoneCall aria-hidden className="h-4 w-4" />{t.call} {CONTACT.phoneDisplay}</TrackedLink>
          <TrackedLink href={CONTACT.mailto} placement="hero" className={optionClass}><Mail aria-hidden className="h-4 w-4" />{t.email}</TrackedLink>
          <TrackedLink href={lang === "th" ? CONTACT.whatsappUrl : CONTACT.lineUrl} placement="hero" className={optionClass}>
            {lang === "th" ? <WhatsAppIcon aria-hidden className="h-5 w-5" /> : <LineIcon aria-hidden className="h-5 w-5" />}{lang === "th" ? "WhatsApp" : "LINE"}
          </TrackedLink>
          <WeChatCta placement="hero" label="WeChat" variant="secondary" className="!min-h-11 !py-3" />
          <a href="#contact" className={`${optionClass} !border-primary/50 !text-primary`}>{t.form}<ArrowDown aria-hidden className="h-4 w-4" /></a>
        </div>
      </div>
    </section>
    <section id="contact" className="scroll-mt-24 border-b border-border/60 bg-card/30">
      <div className="mx-auto max-w-3xl px-4 py-10">
        <h2 className="mb-6 text-center font-serif text-2xl font-bold">{t.heading}</h2>
        <LeadForm lang={lang} />
      </div>
    </section>
    <section className="mx-auto max-w-3xl px-4 py-10" aria-label={t.details}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>{page.body}</ReactMarkdown>
    </section>
  </>;
}
