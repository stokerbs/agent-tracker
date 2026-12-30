"use client";

import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Send, CheckCircle2, Loader2, LockKeyhole } from "lucide-react";
import { prepareDirectLead } from "@/lib/marketing/direct-ads";
import { prepareAnalyticsLead } from "@/lib/marketing/measurement-consent";
import { track } from "@/lib/marketing/analytics";
import { getAttribution } from "@/lib/marketing/attribution";
import { PRIVACY_PATH } from "@/lib/marketing/privacy-notice";
import {
  CONSULTATION_CATEGORIES, categoryLabel, consultationCategory, acknowledgedLead,
  type ConsultationLang, type ConsultationChannel, type ConsultationCategory,
} from "@/lib/marketing/consultation";

type Lang = ConsultationLang;
const COPY = {
  th: {
    name: "ชื่อหรือชื่อเล่น (ไม่บังคับ)", category: "ประเภทบริการ", choose: "— เลือกประเภทบริการ —",
    channel: "ช่องทางที่สะดวกให้ติดต่อกลับ", phone: "หมายเลขโทรศัพท์", line: "LINE ID", whatsapp: "หมายเลข WhatsApp พร้อมรหัสประเทศ", email: "อีเมล", wechat: "WeChat ID",
    objective: "เป้าหมายที่ต้องการปรึกษาโดยย่อ", timeframe: "วันที่สะดวกให้เริ่มงาน (ไม่บังคับ)",
    contactPrivacy: "เล่าเฉพาะเป้าหมายโดยย่อ ไม่ส่งเอกสาร ภาพถ่าย หลักฐาน หรือข้อมูลส่วนตัวของบุคคลอื่นในการปรึกษาครั้งแรก",
    privacy: "สำหรับการปรึกษาครั้งแรก โปรดระบุเพียงเป้าหมายโดยย่อ ไม่ส่งเอกสารระบุตัวตน ภาพถ่าย หลักฐาน หรือข้อมูลส่วนตัวของบุคคลอื่น ทีมงานจะอธิบายขั้นตอนรับข้อมูลเพิ่มเติมเมื่อเหมาะสม",
    consent: "ฉันอ่านนโยบายความเป็นส่วนตัวแล้ว และยินยอมให้ใช้ข้อมูลที่ให้ไว้เพื่อตอบการปรึกษานี้ ตาม", consentLink: "นโยบายความเป็นส่วนตัว",
    submit: "ขอรับคำปรึกษาส่วนตัว", sending: "กำลังส่ง…", successTitle: "ได้รับคำขอปรึกษาแล้ว", successBody: "โปรดเก็บหมายเลขอ้างอิงนี้ ทีมงานจะติดต่อกลับผ่านช่องทางที่คุณเลือก", refLabel: "หมายเลขอ้างอิง",
    errRate: "ส่งบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่", errGeneric: "ยังส่งไม่สำเร็จ ข้อมูลของคุณยังอยู่ในฟอร์ม กรุณาลองใหม่", required: "กรุณาเลือกบริการ ระบุช่องทางติดต่อและเป้าหมายโดยย่อ พร้อมยอมรับนโยบายความเป็นส่วนตัว", invalidContact: "กรุณาตรวจสอบข้อมูลติดต่อให้ถูกต้อง", requiredNote: "ต้องกรอกทุกช่อง ยกเว้นช่องที่ระบุว่าไม่บังคับ",
  },
  en: {
    name: "Name or nickname (optional)", category: "Service category", choose: "— Select a service —",
    channel: "Preferred contact channel", phone: "Phone number", line: "LINE ID", whatsapp: "WhatsApp number with country code", email: "Email address", wechat: "WeChat ID",
    objective: "Brief consultation objective", timeframe: "Preferred start date (optional)",
    contactPrivacy: "Describe only your objective. Do not send third-party identity documents, photographs, evidence or private records.",
    privacy: "For an initial consultation, describe only your objective. Do not send third-party identity documents, photographs, evidence or private records. Our team will explain any further information needed through an appropriate intake process.",
    consent: "I have read the Privacy Policy and consent to the use of the information I provide to respond to this consultation, under the", consentLink: "Privacy Policy",
    submit: "Request a private consultation", sending: "Sending…", successTitle: "Consultation request received", successBody: "Please keep this reference. Our team will respond through your selected contact channel.", refLabel: "Reference",
    errRate: "Too many requests. Please wait a moment and try again.", errGeneric: "Your request could not be sent. Your information is still in the form; please try again.", required: "Please select a service, provide a contact and brief objective, and accept the Privacy Policy.", invalidContact: "Please check your contact details.", requiredNote: "All fields are required unless marked optional.",
  },
  zh: {
    name: "姓名或昵称（选填）", category: "服务类别", choose: "— 请选择服务 —",
    channel: "希望的联系渠道", phone: "电话号码", line: "LINE ID", whatsapp: "WhatsApp 号码（含国家代码）", email: "电子邮箱", wechat: "微信号",
    objective: "咨询目标简述", timeframe: "希望开始的日期（选填）",
    contactPrivacy: "初次咨询请勿提供他人的身份信息、私人记录、证件、照片或证据材料。",
    privacy: "初次咨询只需简述目标。请勿填写他人的身份信息、私人记录，也不要发送身份证件、照片或证据材料。确认服务范围与授权后，我们会说明适当的后续资料接收流程。",
    consent: "我已阅读隐私说明，并同意为回复本次咨询而处理我提供的信息。详情请见", consentLink: "隐私政策",
    submit: "预约保密咨询", sending: "提交中…", successTitle: "已收到您的咨询", successBody: "请保存此参考编号，我们会通过您选择的渠道联系您。", refLabel: "参考编号",
    errRate: "提交过于频繁，请稍后再试。", errGeneric: "提交失败，您填写的信息仍保留在表单中，请重试。", required: "请选择服务、填写联系方式和咨询目标，并同意隐私说明。", invalidContact: "请检查联系方式是否正确。", requiredNote: "除标明选填的项目外，其余项目均为必填。",
  },
} as const;

/** Initial consultation only. Existing endpoints and CRM source remain intact. */
export function LeadForm({ lang = "th", defaultCaseType, chineseIntake = false, appearance = "default" }: { lang?: Lang; defaultCaseType?: string; chineseIntake?: boolean; appearance?: "default" | "contact" }) {
  const t = COPY[lang];
  const contactAppearance = appearance === "contact";
  const id = useId();
  const path = usePathname() ?? "";
  const [category, setCategory] = useState<ConsultationCategory | "">(() => consultationCategory(path, defaultCaseType));
  const [channel, setChannel] = useState<ConsultationChannel>(lang === "zh" ? contactAppearance ? "email" : "wechat" : lang === "en" ? "whatsapp" : "line");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [leadRef, setLeadRef] = useState("");
  // A synchronous guard blocks repeated taps before React has rendered disabled.
  useEffect(() => {
    // Only a fixed service key may prefill the form; query strings never reach analytics.
    const preset = new URL(window.location.href).searchParams.get("service") ?? undefined;
    setCategory(consultationCategory(path, defaultCaseType) || consultationCategory("", preset));
  }, [path, defaultCaseType]);
  const submitting = useRef(false);
  const measured = useRef(false);
  const completed = useRef(false);
  const successHeading = useRef<HTMLHeadingElement>(null);
  const channels: ConsultationChannel[] = lang === "zh" ? contactAppearance ? ["email", "wechat"] : ["wechat", "email"] : lang === "en" ? ["whatsapp", "email", "phone", "line"] : ["line", "phone", "email", "whatsapp"];
  const busy = state === "sending";
  const inputCls = `${contactAppearance ? "dp-contact-control " : ""}min-h-11 w-full rounded-lg border border-border bg-background/60 px-3.5 py-3 text-base outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background`;
  const labelCls = `${contactAppearance ? "dp-contact-label " : ""}mb-1.5 block text-sm font-medium`;
  const channelLabel = (key: ConsultationChannel) => key === "phone" ? (lang === "th" ? "โทรศัพท์" : lang === "zh" ? "电话" : "Phone") : key === "email" ? (lang === "th" ? "อีเมล" : lang === "zh" ? "电子邮箱" : "Email") : key === "wechat" ? (lang === "zh" ? "微信" : "WeChat") : key === "line" ? "LINE" : "WhatsApp";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting.current || completed.current) return;
    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    const fd = new FormData(form);
    const name = String(fd.get("name") ?? "").trim();
    const contact = String(fd.get("contact") ?? "").trim();
    const objective = String(fd.get("message") ?? "").trim();
    const website = String(fd.get("website") ?? "");
    if (!category || !contact || objective.length < 5 || !fd.get("consent")) {
      setState("error"); setError(t.required); return;
    }
    if ((channel === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) || ((channel === "phone" || channel === "whatsapp") && contact.replace(/\D/g, "").length < 6) || contact.length < 2) {
      setState("error"); setError(t.invalidContact); form.elements.namedItem("contact") instanceof HTMLElement && (form.elements.namedItem("contact") as HTMLElement).focus(); return;
    }
    const recordDirect = prepareDirectLead();
    const {canRecordLegacy, recordAnalytics} = prepareAnalyticsLead();
    submitting.current = true;
    setState("sending"); setError("");
    try {
      let res: Response;
      if (chineseIntake) {
        const intake = new FormData();
        intake.set("name", name);
        intake.set("service", category);
        intake.set("contactChannel", channel);
        intake.set(channel === "email" ? "email" : "wechatId", contact);
        intake.set("objective", objective);
        intake.set("preferredStart", String(fd.get("preferredStart") ?? ""));
        intake.set("consent", "true"); intake.set("website", website);
        const attr = getAttribution();
        if (attr) {
          for (const [key, value] of Object.entries({ landingPage: attr.landing_page, referrer: attr.referrer, utmSource: attr.utm_source, utmMedium: attr.utm_medium, utmCampaign: attr.utm_campaign, utmTerm: attr.utm_term, utmContent: attr.utm_content, gclid: attr.gclid })) {
            if (value) intake.set(key, value);
          }
        }
        res = await fetch("/api/marketing/zh-intake", { method: "POST", body: intake });
      } else {
        res = await fetch("/api/marketing/lead", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ name, phone: channel === "email" || channel === "wechat" ? undefined : contact, email: channel === "email" ? contact : undefined, wechatId: channel === "wechat" ? contact : undefined, contactChannel: channel, caseType: categoryLabel(category, lang), message: objective, preferredStart: String(fd.get("preferredStart") ?? ""), locale: lang, consent: true, attribution: getAttribution() ?? undefined, website }),
        });
      }
      const data = (await res.json().catch(() => ({}))) as { ok?: unknown; leadRef?: unknown };
      if (acknowledgedLead(res.ok, data, "")) {
        completed.current = true;
        setLeadRef(data.leadRef); setState("done");
        form.reset();
        requestAnimationFrame(() => successHeading.current?.focus());
        if (acknowledgedLead(res.ok, data, website) && !measured.current) {
          measured.current = true;
          // Only fixed service keys; never contact details, objective or arbitrary URLs.
          try {
            if (canRecordLegacy()) {
              if (chineseIntake) track({ event: "zh_intake_submitted", service: category, country: "", budget_range: "", urgency: "", page: "/zh/contact" });
              else track({ event: "lead_submitted", case_type: category, locale: lang });
            }
          } catch { /* Legacy tracking must not interrupt independent destinations. */ }
          try { recordDirect(); } catch { /* Keep successful submissions successful. */ }
          try {
            recordAnalytics();
          } catch { /* Measurement must never change a successful consultation. */ }
        }
        return;
      }
      setState("error"); setError(res.status === 429 ? t.errRate : t.errGeneric);
    } catch {
      setState("error"); setError(t.errGeneric);
    } finally {
      submitting.current = false;
    }
  }

  if (state === "done") return (
    <div role="status" aria-live="polite" className={`${contactAppearance ? "dp-contact-success " : ""}rounded-xl border border-primary/40 bg-primary/5 p-6 text-center`}>
      <CheckCircle2 className="mx-auto h-10 w-10 text-primary" aria-hidden="true" />
      <h3 ref={successHeading} tabIndex={-1} className="mt-3 font-serif text-lg font-bold outline-none">{t.successTitle}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{t.successBody}</p>
      <p className="mt-4 break-words text-sm">{t.refLabel}: <code className="text-primary">{leadRef}</code></p>
    </div>
  );

  return (
    <form onSubmit={onSubmit} aria-busy={busy} aria-describedby={`${id}-notice`} className={contactAppearance ? "dp-contact-form space-y-6 text-left" : "mx-auto max-w-md space-y-4 text-left"}>
      {contactAppearance ? (
        <div id={`${id}-notice`} role="note" className="dp-contact-notice">
          <LockKeyhole className="h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="text-sm leading-relaxed">{t.contactPrivacy}</p>
        </div>
      ) : <p id={`${id}-notice`} className="text-sm leading-relaxed text-muted-foreground">{t.privacy}</p>}
      <p className="text-xs text-muted-foreground">{t.requiredNote}</p>
      <fieldset disabled={busy} className={`${contactAppearance ? "dp-contact-fields " : ""}min-w-0 space-y-4`}>
        <div><label htmlFor={`${id}-category`} className={labelCls}>{t.category}</label>
          <select id={`${id}-category`} name="caseType" required value={category} onChange={(e) => setCategory(e.target.value as ConsultationCategory)} className={inputCls}>
            <option value="" disabled>{t.choose}</option>
            {(Object.keys(CONSULTATION_CATEGORIES) as ConsultationCategory[]).map((key) => <option key={key} value={key}>{categoryLabel(key, lang)}</option>)}
          </select>
        </div>
        {contactAppearance ? (
          <fieldset className="dp-contact-channels">
            <legend className={labelCls}>{t.channel}</legend>
            <div className="dp-contact-channel-options">
              {channels.map((key) => (
                <label key={key} htmlFor={`${id}-channel-${key}`} data-selected={channel === key} className="dp-contact-channel">
                  <input id={`${id}-channel-${key}`} className="dp-contact-channel-radio" type="radio" name="contactChannel" value={key} checked={channel === key} onChange={() => setChannel(key)} />
                  <span>{channelLabel(key)}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <div><label htmlFor={`${id}-channel`} className={labelCls}>{t.channel}</label>
            <select id={`${id}-channel`} name="contactChannel" value={channel} onChange={(e) => setChannel(e.target.value as ConsultationChannel)} className={inputCls}>
              {channels.map((key) => <option key={key} value={key}>{key === "phone" ? t.phone : key === "email" ? t.email : key === "wechat" ? "微信 WeChat" : key === "line" ? "LINE" : "WhatsApp"}</option>)}
            </select>
          </div>
        )}
        <div><label htmlFor={`${id}-contact`} className={labelCls}>{t[channel]}</label>
          <input key={channel} id={`${id}-contact`} name="contact" required minLength={2} maxLength={channel === "email" ? 120 : 60} type={channel === "email" ? "email" : channel === "phone" || channel === "whatsapp" ? "tel" : "text"} inputMode={channel === "email" ? "email" : channel === "phone" || channel === "whatsapp" ? "tel" : "text"} autoComplete={channel === "email" ? "email" : channel === "phone" || channel === "whatsapp" ? "tel" : "off"} autoCapitalize="none" spellCheck={false} className={inputCls} />
        </div>
        <div><label htmlFor={`${id}-objective`} className={labelCls}>{t.objective}</label>
          <textarea id={`${id}-objective`} name="message" required minLength={5} maxLength={800} rows={3} className={inputCls} />
        </div>
        <div><label htmlFor={`${id}-timeframe`} className={labelCls}>{t.timeframe}</label>
          <input id={`${id}-timeframe`} name="preferredStart" type="date" className={`${inputCls} min-w-0`} />
        </div>
        {contactAppearance ? (
          <details className="dp-contact-optional">
            <summary className="cursor-pointer text-sm font-medium">{t.name}</summary>
            <div className="mt-3"><label htmlFor={`${id}-name`} className={labelCls}>{t.name}</label>
              <input id={`${id}-name`} name="name" maxLength={80} autoComplete="nickname" className={inputCls} />
            </div>
          </details>
        ) : (
          <div><label htmlFor={`${id}-name`} className={labelCls}>{t.name}</label>
            <input id={`${id}-name`} name="name" maxLength={80} autoComplete="nickname" className={inputCls} />
          </div>
        )}
        <div className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true"><label htmlFor={`${id}-website`}>Website</label><input id={`${id}-website`} type="text" name="website" tabIndex={-1} autoComplete="off" /></div>
        <div className={`${contactAppearance ? "dp-contact-consent " : ""}flex min-h-11 items-start gap-2.5 text-sm leading-relaxed text-muted-foreground`}>
          <input id={`${id}-consent`} type="checkbox" name="consent" required className="mt-1 h-5 w-5 shrink-0 accent-primary" />
          <label htmlFor={`${id}-consent`}>{t.consent}{" "}<a href={PRIVACY_PATH[lang]} target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-2">{t.consentLink}</a></label>
        </div>
      </fieldset>
      {state === "error" && <p id={`${id}-error`} role="alert" className={`${contactAppearance ? "dp-contact-error " : ""}rounded-lg border border-destructive/40 p-3 text-sm text-destructive`}>{error}</p>}
      <button type="submit" disabled={busy} aria-describedby={state === "error" ? `${id}-error` : undefined} className={`${contactAppearance ? "dp-contact-submit " : ""}inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 font-semibold leading-relaxed text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60`}>
        {busy ? <><Loader2 className="h-4 w-4 motion-safe:animate-spin" aria-hidden="true" />{t.sending}</> : <><Send className="h-4 w-4 shrink-0" aria-hidden="true" />{t.submit}</>}
      </button>
    </form>
  );
}
