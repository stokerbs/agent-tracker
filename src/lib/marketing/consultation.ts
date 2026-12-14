/** Public consultation options. Stable keys keep form choices out of free-text analytics. */
export type ConsultationLang = "th" | "en" | "zh";
export const CONTACT_CHANNELS = ["phone", "line", "whatsapp", "email", "wechat"] as const;
export type ConsultationChannel = (typeof CONTACT_CHANNELS)[number];
export const CONSULTATION_CATEGORIES = {
  relationship: ["สืบชู้สาว", "Cheating spouse", "婚姻 / 感情调查"],
  asset: ["สืบทรัพย์สิน", "Asset search", "资产调查"],
  background: ["เช็คประวัติบุคคล", "Background check", "个人背景核实"],
  find_person: ["ตามหาคน", "Find a person", "寻人"],
  cyber: ["นักสืบไอที / ออนไลน์", "Cyber / online", "网络调查"],
  mystery_shopper: ["ลูกค้าปริศนา (Mystery Shopper)", "Mystery shopper", "神秘顾客"],
  corporate: ["งานสืบสวนองค์กร", "Corporate investigation", "企业调查"],
  due_diligence: ["ตรวจสอบธุรกิจและคู่ค้า", "Business due diligence", "商业尽职调查"],
  partner_verification: ["ตรวจสอบหุ้นส่วนทางธุรกิจ", "Business partner verification", "商业合作伙伴核实"],
  fraud: ["สืบสวนการฉ้อโกง", "Fraud investigation", "欺诈调查"],
  legal: ["สนับสนุนงานทนายความ", "Legal support", "法律调查支持"],
  on_site: ["ตรวจสอบสถานที่", "On-site verification", "实地核实"],
  other: ["บริการอื่นที่ชอบด้วยกฎหมาย", "Other lawful services", "其他合法服务"],
} as const;
export type ConsultationCategory = keyof typeof CONSULTATION_CATEGORIES;
export function categoryLabel(category: ConsultationCategory, lang: ConsultationLang): string {
  return CONSULTATION_CATEGORIES[category][lang === "th" ? 0 : lang === "en" ? 1 : 2];
}
export function consultationCategory(path: string, explicit?: string): ConsultationCategory | "" {
  let decoded = path;
  try { decoded = decodeURIComponent(path); } catch { /* Keep malformed URL harmless. */ }
  if (/สำหรับทนายความ|for-law-firms|legal-support/.test(decoded)) return "legal";
  if (/ตรวจสอบธุรกิจและคู่ค้า|due-diligence|business-due-diligence/.test(decoded)) return "due_diligence";
  if (/fraud|ฉ้อโกง/.test(decoded)) return "fraud";
  if (explicit && Object.prototype.hasOwnProperty.call(CONSULTATION_CATEGORIES, explicit)) return explicit as ConsultationCategory;
  for (const [key, labels] of Object.entries(CONSULTATION_CATEGORIES)) {
    if ((labels as readonly string[]).includes(explicit ?? "")) return key as ConsultationCategory;
  }
  // Existing service-page defaults use these legacy labels.
  if (explicit === "Other" || explicit === "อื่น ๆ" || explicit === "其他") return "other";
  return "";
}

/** Only an explicit successful server acknowledgment may start lead measurement. */
export function acknowledgedLead(responseOk: boolean, data: { ok?: unknown; leadRef?: unknown }, honeypot: string): data is { ok: true; leadRef: string } {
  return responseOk && data.ok === true && typeof data.leadRef === "string" && data.leadRef.trim().length > 0 && !honeypot;
}
