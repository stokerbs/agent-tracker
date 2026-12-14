import Link from "next/link";
import type { CSSProperties } from "react";
import {
  Activity, Radio, LayoutDashboard, Navigation, BriefcaseBusiness, Clock3,
  FolderLock, FileText, ReceiptText, Wallet, ShieldCheck, CalendarDays, type LucideIcon,
} from "lucide-react";
import type { AgentStatus, UserRole } from "@/lib/types";
import "./field-home.css";

export interface MenuCard {
  icon: string;
  label: string;
  sub: string;
  accent: string;
  href: string;
  active?: boolean;
  roles?: UserRole[];
}

export interface FieldHomeProps {
  name: string;
  roleLabel: string;
  code?: string | null;
  status?: AgentStatus | null;
  statusLabel: string;
  ops: MenuCard[];
  field: MenuCard[];
  en: boolean;
}

const icons: Record<string, LucideIcon> = {
  "layout-dashboard": LayoutDashboard, radio: Radio, navigation: Navigation,
  briefcase: BriefcaseBusiness, clock: Clock3, "folder-lock": FolderLock,
  "file-text": FileText, receipt: ReceiptText, wallet: Wallet,
};

// Decorative compass rose. No location, device heading, or map data.
function Compass() {
  return <svg className="fh-compass" aria-hidden="true" viewBox="0 0 200 200" fill="none">
    <defs>
      <linearGradient id="fh-metal" x2="1" y2="1">
        <stop stopColor="#fff3c6"/><stop offset=".37" stopColor="#e6ab48"/>
        <stop offset=".65" stopColor="#9e702e"/><stop offset="1" stopColor="#f5cf84"/>
      </linearGradient>
      <radialGradient id="fh-glass">
        <stop stopColor="#26344a"/><stop offset=".82" stopColor="#111a2a"/><stop offset="1" stopColor="#342b23"/>
      </radialGradient>
    </defs>
    <circle cx="100" cy="100" r="98" stroke="#efb74f" opacity=".27"/>
    <circle cx="100" cy="100" r="90" fill="url(#fh-glass)" stroke="url(#fh-metal)" strokeWidth="2"/>
    <circle cx="100" cy="100" r="86" stroke="#d6aa67" strokeWidth=".6"/>
    <circle cx="100" cy="100" r="71" stroke="#d6aa67" strokeOpacity=".35"/>
    <circle cx="100" cy="100" r="51" stroke="#e6b45c" strokeDasharray="1 4" opacity=".55"/>
    {Array.from({length:72},(_,i)=><path key={i} transform={`rotate(${i*5} 100 100)`}
      d={i%9===0 ? "M100 16v11" : i%3===0 ? "M100 16v7" : "M100 16v3"}
      stroke={i%3===0?"#ffe3a0":"#a08969"} strokeWidth={i%9===0?2:1}/>)}
    {["N","E","S","W"].map((dir,i)=><g key={dir} transform={`rotate(${i*90} 100 100)`}>
      <text x="100" y="44" fill={i===0?"#ffcf78":"#e2d6bc"} fontSize="13" fontWeight="600" textAnchor="middle">{dir}</text>
      <path d="M100 52L108 92 131 69 110 100H100Z" fill="#ddaf61" opacity=".45"/>
      <path d="M100 52L92 92 69 69 90 100H100Z" fill="#ddaf61" opacity=".15"/>
    </g>)}
    <g transform="rotate(31 100 100)">
      <g className="fh-needle">
        <path d="M100 22L114 100 100 178 86 100Z" fill="#080f1c" stroke="#070c14" strokeWidth="4"/>
        <path d="M100 22L114 100H86Z" fill="#ffe5a5"/>
        <path d="M100 22L114 100H100Z" fill="#dc922d"/>
        <path d="M86 100H114L100 178Z" fill="#b8c4d0"/>
        <path d="M86 100H100V178Z" fill="#586980"/>
      </g>
    </g>
    <circle cx="100" cy="100" r="10" fill="url(#fh-metal)" stroke="#141925" strokeWidth="2"/>
    <circle cx="100" cy="100" r="4" fill="#172132"/>
  </svg>;
}

export function FieldHome({ name, roleLabel, code, status, statusLabel, ops, field, en }: FieldHomeProps) {
  const cards = [...ops, ...field];
  const today = new Intl.DateTimeFormat(en ? "en-GB" : "th-TH", {
    timeZone:"Asia/Bangkok", day:"numeric", month:"short",
  }).format(new Date());
  return <section className="field-launch" aria-labelledby="field-title">
    <header className="fh-title">
      <div>
        <p><Activity size={17} aria-hidden />Detective Pulse</p>
        <h1 id="field-title">{en ? "Field hub" : "ศูนย์ภาคสนาม"}</h1>
      </div>
      <span><CalendarDays size={16} aria-hidden />{today}</span>
    </header>
    <div className="fh-hero">
      <div className="fh-contours" aria-hidden />
      <Compass />
      <div className="fh-identity">
        <p className="fh-role"><ShieldCheck size={16} aria-hidden />{roleLabel}</p>
        <h2>{en ? "Hello" : "สวัสดี"}{name ? ", " + name : ""}</h2>
        {code && <p className="fh-code">{code}</p>}
        <p className="fh-status" data-status-kind={status ?? "unknown"}>{statusLabel}</p>
      </div>
    </div>
    <h2 className="fh-heading" id="fh-menu">{en ? "All tools" : "เมนูทั้งหมด"}</h2>
    <nav className="fh-grid" aria-labelledby="fh-menu">
      {cards.map((item,i)=>{
        const Icon = icons[item.icon];
        return <Link key={item.href} href={item.href} prefetch={false}
          className="fh-tool" data-icon={item.icon} data-feature={item.active && !!status || undefined}
          style={{"--fh-delay": (i*32)+"ms", "--fh-tone":item.accent} as CSSProperties}>
          <span>{Icon && <Icon size={25} strokeWidth={1.75} aria-hidden />}</span>
          {item.label}
        </Link>;
      })}
    </nav>
  </section>;
}
