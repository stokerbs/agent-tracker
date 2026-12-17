import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Mail, PhoneCall, Scale, UserRound } from "lucide-react";
import { Breadcrumb } from "./breadcrumb";
import { OverseasContactNote } from "./overseas-contact-note";
import { inquiryHours } from "./inquiry-hours";
import { LeadForm } from "./lead-form";
import { TrackedLink } from "./tracked-link";
import { WeChatCta } from "./zh/wechat-cta";
import { LineIcon, WhatsAppIcon } from "./brand-icons";
import { CONTACT } from "@/lib/marketing/contact";
import type { ConsultationLang } from "@/lib/marketing/consultation";

const COPY = {
  th: {
    home: "หน้าแรก", contact: "ติดต่อนักสืบ", eyebrow: "ปรึกษาเบื้องต้น · Detective Pulse",
    lead: "ปรึกษานักสืบส่วนตัว", accent: "เริ่มจากเป้าหมายของคุณ",
    intro: "เล่าเป้าหมายโดยย่อ เราจะอธิบายขอบเขตที่ทำได้และขั้นตอนถัดไป การปรึกษาครั้งแรกไม่ต้องส่งเอกสาร ภาพถ่าย หรือหลักฐาน",
    consult: "ขอคำปรึกษาส่วนตัว", chat: "ปรึกษาทาง LINE", call: "โทร", email: "อีเมล",
    steps: ["บอกเป้าหมาย", "ประเมินขอบเขต", "เลือกช่องทางคุย"],
    formTitle: "เริ่มต้นการปรึกษา", formIntro: "ใช้ข้อมูลติดต่อเพียงช่องทางเดียว",
    note: "หลังประเมินขอบเขตและยืนยันสิทธิ์แล้ว ทีมงานจะแนะนำขั้นตอนรับข้อมูลเพิ่มเติมที่เหมาะสม",
    people: "ลูกค้าบุคคล", peopleBody: "เรื่องความสัมพันธ์ ประวัติบุคคล และการตามหาคน",
    business: "องค์กรและธุรกิจ", businessBody: "ตรวจสอบธุรกิจ คู่ค้า และข้อเท็จจริงก่อนตัดสินใจ",
    legal: "ทนายความและสำนักงานกฎหมาย", legalBody: "ตรวจสอบข้อเท็จจริงและรายงานประกอบการทำงาน",
    peopleHref: "/#services", businessHref: "/ตรวจสอบธุรกิจและคู่ค้า", legalHref: "/สำหรับทนายความ",
    dock: "ช่องทางปรึกษาด่วน", journey: "เลือกบริการที่เหมาะกับคุณ",
  },
  en: {
    home: "Home", contact: "Contact", eyebrow: "Initial consultation · Detective Pulse",
    lead: "Consult our Thailand team", accent: "in English from abroad",
    intro: "Tell us what you need to clarify and where in Thailand the work would take place. We’ll discuss lawful options, timing and fees before you decide. Your first consultation needs no identity documents, photographs or evidence.",
    consult: "Request a consultation", chat: "Chat on WhatsApp", call: "Call", email: "Email",
    steps: ["Outline your objective", "Choose how we reply", "Discuss scope and fees"],
    formTitle: "Start a conversation", formIntro: "One contact method is enough",
    note: "After confirming scope and authorization, our team will explain the appropriate process for any further information.",
    people: "Individual clients", peopleBody: "Relationship concerns, background checks and locating people.",
    business: "Corporate & business", businessBody: "Due diligence and partner verification before a decision.",
    legal: "Lawyers & law firms", legalBody: "Fact finding and written reports to support your legal work.",
    peopleHref: "/en#services", businessHref: "/en/due-diligence-thailand", legalHref: "/en/for-law-firms",
    dock: "Quick consultation", journey: "Find the right support",
  },
  zh: {
    home: "首页", contact: "联系我们", eyebrow: "泰国本地调查与核实 · Detective Pulse",
    lead: "先沟通目标，", accent: "再决定下一步",
    intro: "简述您的目标，我们会说明可行的服务范围与后续步骤。初次咨询无需提供证件、照片或证据材料。",
    consult: "预约保密咨询", chat: "微信咨询", call: "致电", email: "电子邮箱",
    steps: ["说明目标", "确认范围", "选择沟通方式"],
    formTitle: "预约初步咨询", formIntro: "只需一种联系方式",
    note: "确认服务范围与授权后，再安排适当的后续资料接收。",
    people: "个人客户", peopleBody: "感情关系、个人背景核实与寻人需求。",
    business: "企业客户", businessBody: "商业尽职调查、合作伙伴核实与实地核实。",
    legal: "律师事务所", legalBody: "事实核实、书面报告与泰国本地调查协作。",
    peopleHref: "/zh#services", businessHref: "/zh/business-due-diligence", legalHref: "/zh/partners",
    dock: "快捷咨询", journey: "选择适合您的服务",
  },
} as const;

/** Shared contact-only presentation. Existing logo, destinations and form contracts stay intact. */
export function ContactExperience({ lang }: { lang: ConsultationLang }) {
  const t = COPY[lang];
  const formId = lang === "zh" ? "intake" : "contact";
  const home = lang === "th" ? "/" : "/" + lang;
  const anchor = "#" + formId;
  const chat = lang === "zh"
    ? <WeChatCta placement="hero" label={t.chat} variant="secondary" className="dp-contact-secondary" />
    : <TrackedLink href={lang === "th" ? CONTACT.lineUrl : CONTACT.whatsappUrl} placement="hero" className="dp-contact-secondary">
        {lang === "th" ? <LineIcon aria-hidden className="h-5 w-5" /> : <WhatsAppIcon aria-hidden className="h-5 w-5" />}{t.chat}
      </TrackedLink>;
  const journeys = [
    { title: t.people, body: t.peopleBody, href: t.peopleHref, Icon: UserRound },
    { title: t.business, body: t.businessBody, href: t.businessHref, Icon: BriefcaseBusiness },
    { title: t.legal, body: t.legalBody, href: t.legalHref, Icon: Scale },
  ];

  return (
    <div className="dp-contact-experience" data-contact-language={lang}>
      <div className="dp-contact-wrap">
        <Breadcrumb items={[{ name: t.home, href: home }, { name: t.contact }]} />
        <div className="dp-contact-layout">
          <section className="dp-contact-intro" aria-labelledby="contact-title">
            <Image src="/marketing/logo.png" alt="Detective Pulse" width={402} height={111} priority className="dp-contact-logo" />
            <p className="dp-contact-eyebrow">{t.eyebrow}</p>
            <h1 id="contact-title" className="dp-contact-title">
              <span>{t.lead}</span>{lang === "en" && " "}<span>{t.accent}</span>
            </h1>
            <p className="dp-contact-description">{t.intro}</p>
            <div className="dp-contact-actions">
              <a href={anchor} className="dp-contact-primary">{t.consult}<ArrowRight aria-hidden className="h-4 w-4 shrink-0" /></a>
              {chat}
            </div>
            <nav className="dp-contact-options" aria-label={t.contact}>
              <TrackedLink href={CONTACT.phoneTel} placement="hero"><PhoneCall aria-hidden /><span>{t.call}</span></TrackedLink>
              <TrackedLink href={lang === "en" ? CONTACT.lineUrl : CONTACT.whatsappUrl} placement="hero">
                {lang === "en" ? <LineIcon aria-hidden /> : <WhatsAppIcon aria-hidden />}<span>{lang === "en" ? "LINE" : "WhatsApp"}</span>
              </TrackedLink>
              <TrackedLink href={CONTACT.mailto} placement="hero"><Mail aria-hidden /><span>{t.email}</span></TrackedLink>
            </nav>
            {lang !== "zh" && <div className="dp-contact-wechat"><WeChatCta placement="hero" label="WeChat" variant="compact" className="dp-contact-text-link" /></div>}
            <ol className="dp-contact-process">
              {t.steps.map((step, index) => <li key={step}><span aria-hidden>{index + 1}</span><p>{step}</p></li>)}
            </ol>
            <div className="dp-contact-dossier" aria-hidden="true"><span>DETECTIVE PULSE</span><small>PRIVATE CONSULTATION</small><i /></div>
          </section>
          <section id={formId} className="dp-contact-card" aria-labelledby="consultation-title">
            <div className="dp-contact-card-heading">
              <p className="dp-contact-eyebrow">Consultation</p>
              <h2 id="consultation-title">{t.formTitle}</h2>
              <p>{t.formIntro}</p>
              <p>{inquiryHours[lang].detail}</p>
            </div>
            {lang === "en" && <OverseasContactNote />}
            <LeadForm lang={lang} chineseIntake={lang === "zh"} appearance="contact" />
            <p className="dp-contact-intake-note">{t.note}</p>
          </section>
        </div>
        <section className="dp-contact-journeys" aria-label={t.journey}>
          {journeys.map(({ title, body, href, Icon }) => <Link href={href} key={title} prefetch={false}>
            <div><Icon aria-hidden /><h2>{title}</h2><ArrowRight aria-hidden className="dp-contact-card-arrow" /></div><p>{body}</p>
          </Link>)}
        </section>
      </div>
      <nav className="dp-contact-dock" aria-label={t.dock}>
        {lang === "zh"
          ? <WeChatCta placement="sticky" label={t.chat} variant="secondary" className="dp-contact-secondary" />
          : <TrackedLink href={lang === "th" ? CONTACT.lineUrl : CONTACT.whatsappUrl} placement="sticky" className="dp-contact-secondary">
              {lang === "th" ? <LineIcon aria-hidden className="h-5 w-5" /> : <WhatsAppIcon aria-hidden className="h-5 w-5" />}{lang === "th" ? "LINE" : "WhatsApp"}
            </TrackedLink>}
        <a href={anchor} className="dp-contact-primary">{t.consult}<ArrowRight aria-hidden className="h-4 w-4 shrink-0" /></a>
      </nav>
    </div>
  );
}
