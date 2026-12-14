import Link from "next/link";
import { ArrowRight, BriefcaseBusiness, Scale, UserRound, MapPin } from "lucide-react";

type Lang = "th" | "en" | "zh";

const COPY = {
  th: {
    title: "เลือกบริการที่เหมาะกับคุณ",
    cards: [
      { title: "ลูกค้าบุคคล", text: "เรื่องความสัมพันธ์ ประวัติบุคคล และการตามหาคน", href: "/#services" },
      { title: "องค์กรและธุรกิจ", text: "ตรวจสอบธุรกิจ คู่ค้า และข้อเท็จจริงก่อนตัดสินใจ", href: "/ตรวจสอบธุรกิจและคู่ค้า" },
      { title: "ทนายความและสำนักงานกฎหมาย", text: "ตรวจสอบข้อเท็จจริงและจัดเตรียมรายงานประกอบการทำงาน", href: "/สำหรับทนายความ" },
    ],
    areas: "พื้นที่ให้บริการ",
    coverage: "ปรึกษางานในกรุงเทพฯ และจังหวัดอื่น ๆ เพื่อประเมินพื้นที่ วิธีดำเนินงาน และค่าเดินทางก่อนตกลงว่าจ้าง",
    bangkok: "นักสืบกรุงเทพ", bangkokHref: "/นักสืบกรุงเทพ", contact: "สอบถามพื้นที่อื่น", contactHref: "/ติดต่อนักสืบ",
  },
  en: {
    title: "Find the right support",
    cards: [
      { title: "Individual clients", text: "Relationship concerns, background checks and locating people.", href: "/en#services" },
      { title: "Corporate & business", text: "Business due diligence and partner verification before a decision.", href: "/en/due-diligence-thailand" },
      { title: "Lawyers & law firms", text: "Fact finding and written reports to support your legal work.", href: "/en/for-law-firms" },
    ],
    areas: "Service areas",
    coverage: "Discuss an assignment in Bangkok or elsewhere in Thailand. Confirm the location, scope and travel expenses before commissioning work.",
    bangkok: "Bangkok investigations", bangkokHref: "/en/private-investigator-bangkok", contact: "Ask about another area", contactHref: "/en/contact",
  },
  zh: {
    title: "选择适合您的服务",
    cards: [
      { title: "个人客户", text: "感情关系、背景核实与寻人需求。", href: "/zh#services" },
      { title: "企业与商业客户", text: "商业尽职调查、合作方核实与实地核实。", href: "/zh/business-due-diligence" },
      { title: "律师与律师事务所", text: "事实核实、书面报告与泰国本地调查协作。", href: "/zh/partners" },
    ],
    areas: "服务地区",
    coverage: "可咨询曼谷及泰国其他地区的委托。具体地点、工作范围与差旅费用须在委托前确认。",
    bangkok: "曼谷调查服务", bangkokHref: "/zh/bangkok", contact: "咨询其他地区", contactHref: "/zh/contact",
  },
} as const;

/** Three explicit routes into the existing service pages, rendered as crawlable links. */
export function CustomerJourneys({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const icons = [UserRound, BriefcaseBusiness, Scale];
  return (
    <section aria-labelledby={`journeys-${lang}`} className="border-y border-border/60 bg-card/30">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:py-10">
        <h2 id={`journeys-${lang}`} className="font-serif text-xl font-bold sm:text-2xl">{t.title}</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          {t.cards.map((card, index) => {
            const Icon = icons[index];
            return <Link key={card.href} href={card.href} className="group rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-primary/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
              <div className="flex items-start gap-3">
                <Icon aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div className="min-w-0">
                  <h3 className="text-base font-semibold leading-relaxed group-hover:text-primary">{card.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{card.text}</p>
                </div>
                <ArrowRight aria-hidden className="ml-auto mt-1 h-4 w-4 shrink-0 text-primary" />
              </div>
            </Link>;
          })}
        </div>
      </div>
    </section>
  );
}

/** Keeps the established /#areas and /en#areas backlinks meaningful. */
export function ServiceAreas({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  return <section id="areas" className="scroll-mt-24 border-t border-border/60">
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h2 className="font-serif text-2xl font-bold">{t.areas}</h2>
      <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">{t.coverage}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href={t.bangkokHref} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-primary/40 px-4 py-2 text-sm text-primary hover:bg-primary/10"><MapPin aria-hidden className="h-4 w-4" />{t.bangkok}</Link>
        <Link href={t.contactHref} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">{t.contact}<ArrowRight aria-hidden className="h-4 w-4" /></Link>
      </div>
    </div>
  </section>;
}
