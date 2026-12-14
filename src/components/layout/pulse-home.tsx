import Link from "next/link";
import { ArrowRight, ChevronRight, Inbox, ReceiptText, FileCheck2, Users, FileText, Clock3, Siren, BriefcaseBusiness, CalendarDays, Activity } from "lucide-react";
import type { UserRole } from "@/lib/types";

function Signal() {
  return (
    <svg className="dp-signal" viewBox="0 0 640 240" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="dp-gold-wave">
          <stop stopColor="#c78a27" stopOpacity="0" />
          <stop offset=".46" stopColor="#e1a338" />
          <stop offset=".72" stopColor="#ffdd92" />
          <stop offset="1" stopColor="#d49226" />
        </linearGradient>
        <radialGradient id="dp-gold-light">
          <stop stopColor="#efa92d" stopOpacity=".31" />
          <stop offset="1" stopColor="#bf7510" stopOpacity="0" />
        </radialGradient>
        <pattern id="dp-dots" width="12" height="12" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r=".85" fill="#ecc681" opacity=".33" />
        </pattern>
      </defs>
      <ellipse cx="438" cy="112" rx="190" ry="176" fill="url(#dp-gold-light)" />
      <path fill="url(#dp-dots)" d="M120 0h540v240H120z" />
      <g stroke="#f1c068" strokeWidth=".8" strokeOpacity=".23">
        <circle cx="435" cy="116" r="136" />
        <circle cx="435" cy="116" r="96" strokeDasharray="2 5" />
        <circle cx="435" cy="116" r="73" />
        <path d="M435 0V240M200 116H640" />
      </g>
      <g stroke="url(#dp-gold-wave)" strokeWidth=".8" opacity=".68">
        {Array.from({length: 30}, (_,i) => {
          const u = i / 29;
          const y = Math.round(146 + 46*u);
          return <path key={i} d={`M0 ${y} C110 ${Math.round(y-130*u)} 177 ${Math.round(74+185*u)} 241 ${Math.round(127+44*u)} S314 ${Math.round(4+235*u)} 373 ${Math.round(125+17*u)} S456 ${Math.round(-55+195*u)} 523 ${Math.round(90+35*u)} S604 ${Math.round(225-117*u)} 689 ${Math.round(49+163*u)}`} />;
        })}
      </g>
      <path className="dp-trace" pathLength="1" d="M118 119H303 Q316 119 320 113L331 100L349 144 371 45 389 173 409 96 420 116H627" stroke="url(#dp-gold-wave)" strokeWidth="2.6" strokeLinejoin="round" />
      <circle className="dp-beacon" cx="435" cy="116" r="14" stroke="#fcd388" strokeOpacity=".75" />
      <circle cx="435" cy="116" r="8" fill="#e1a338" />
      <circle cx="435" cy="116" r="4" fill="#fff8db" />
    </svg>
  );
}

type Props = { role: UserRole; en: boolean; open: number | null; emergency: number; reviews: boolean };

export function PulseHome({ role, en, open, emergency, reviews }: Props) {
  const t = (th:string, english:string) => en ? english : th;
  const staff = role === "admin" || role === "supervisor";
  const admin = role === "admin";
  const urgent = staff && emergency > 0;
  const date = new Intl.DateTimeFormat(en ? "en-GB" : "th-TH", {
    timeZone: "Asia/Bangkok", weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(new Date());
  const rows = [
    admin ? { href: "/leads", icon: Inbox, title: t("ลูกค้าติดต่อเข้า", "Inquiries"), detail: t("เปิดกล่องข้อความและติดตามลูกค้า", "Review inquiries and follow up") }
      : staff ? { href:"/agents", icon:Users, title:t("เจ้าหน้าที่","Agents"), detail:t("ดูความพร้อมของทีม","Check team availability") }
      : { href:"/field", icon:BriefcaseBusiness, title:t("งานภาคสนาม","Field"), detail:t("เปิดพื้นที่ทำงานของคุณ","Open your field workspace") },
    staff ? { href:"/invoices", icon:ReceiptText, title:t("ใบแจ้งหนี้","Invoices"), detail:t("ตรวจเอกสารการเงิน","Review billing documents") }
      : { href:"/expenses",icon:ReceiptText,title:t("ค่าใช้จ่าย","Expenses"), detail:t("ตรวจรายการและใบเสร็จ","Review expenses and receipts") },
    admin && reviews ? { href:"/marketing-insights/ai", icon: FileCheck2, title:t("ศูนย์อนุมัติ","Approvals"),detail:t("ตรวจร่างและดูผลงานทีม AI Marketing","Review drafts and AI Marketing activity") }
      : staff ? { href:"/reports", icon:FileText,title:t("รายงาน","Reports"),detail:t("ตรวจรายงานของทีม","Review team reports") }
      : { href:"/timeline", icon:Clock3,title:t("ไทม์ไลน์","Timeline"),detail:t("ทบทวนกิจกรรมล่าสุด","Review recent activity") },
  ];
  return (
    <section className="dp-today" aria-labelledby="dp-today-title">
      <div className="dp-day">
        <div><h1 id="dp-today-title">{t("วันนี้","Today")}</h1><p>{date}</p></div>
        {staff && <Link className="dp-sos" prefetch={false} href="/emergency"><Siren size={17} aria-hidden />{t("ฉุกเฉิน","Emergency")}</Link>}
      </div>
      <div className="dp-daily">
        <div className="dp-hero">
          <Signal />
          <div className="dp-copy">
            <div>{urgent ? t("แจ้งเตือนฉุกเฉิน","Emergency alerts") : t("คดีที่เปิดอยู่","Open cases")}</div>
            <div className="dp-total"><strong>{urgent ? emergency : open ?? "—"}</strong>{!en && (urgent ? "รายการ" : "คดี")}</div>
            <Link prefetch={false} href={urgent ? "/emergency" : "/cases"} className={urgent ? "urgent" : ""}>
              {urgent ? t("ดูการแจ้งเตือน","View alerts") : t("เปิดรายการคดี","View cases")} <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
        </div>
        <div className="dp-queue">
          <h2>{t("ทางลัด","Quick access")}</h2>
          <div className="dp-list">
            {rows.map(({href,icon:Icon,title,detail}) => (
              <Link key={href} prefetch={false} href={href}>
                <span className="dp-square"><Icon size={21} aria-hidden /></span>
                <span><b>{title}</b><small>{detail}</small></span><ChevronRight size={18} aria-hidden />
              </Link>
            ))}
          </div>
        </div>
      </div>
      {admin && <div className="dp-shortcuts">
        <Link href="/studio/calendar" prefetch={false}><CalendarDays size={17} aria-hidden />{t("ปฏิทิน","Calendar")}</Link>
        <Link href="/marketing-insights" prefetch={false}><Activity size={17} aria-hidden />{t("การตลาด","Marketing")}</Link>
        <Link href="/clients" prefetch={false}><Users size={17} aria-hidden />{t("ลูกค้า","Clients")}</Link>
      </div>}
    </section>
  );
}
