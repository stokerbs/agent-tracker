"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "next-intl";
import { BriefcaseBusiness, ClipboardCheck, Clock3, Eye, EyeOff, House, Inbox, LayoutGrid, Users, ReceiptText, FileText } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import type { UserRole } from "@/lib/types";
import { navForRole } from "./nav-config";

export function PrivacyCover() {
  const dialog = useRef<HTMLDialogElement>(null);
  const en = useLocale() === "en";
  const label = en ? "Privacy screen" : "ซ่อนหน้าจอ";
  return <>
    <button type="button" aria-label={label} title={label} className="dp-privacy" onClick={() => dialog.current?.showModal()}>
      <Eye size={19} aria-hidden />
    </button>
    <dialog className="dp-cover" ref={dialog} aria-label={label}>
      <div>
        <EyeOff size={32} aria-hidden />
        <p>{en ? "Screen hidden" : "ซ่อนหน้าจอแล้ว"}</p>
        <button type="button" onClick={() => dialog.current?.close()}>{en ? "Show screen" : "แสดงหน้าจอ"}</button>
      </div>
    </dialog>
  </>;
}

export function MobileDock({role, reviews, openMenu, expanded}: {
  role: UserRole; reviews:boolean; openMenu:()=>void; expanded:boolean;
}) {
  const path = usePathname();
  const reduce = useReducedMotion();
  const en = useLocale() === "en";
  // These workspaces already provide controls at the bottom of the screen.
  if (/^\/(field|cases|map|emergency)(\/|$)/.test(path) || role === "client") return null;
  const items = navForRole(role).flatMap(s => s.items);
  const byKey = (k:string) => items.find(i => i.labelKey === k)?.href;
  const admin = role === "admin";
  const tabs = [
    [byKey("dashboard"), en ? "Today":"วันนี้", House],
    admin ? [byKey("leads"), en ? "Inbox":"ลูกค้า",Inbox] as const :
      role === "supervisor" ? [byKey("agents"), en ? "Team":"ทีมงาน", Users] as const :
        [byKey("timeline"), en ? "Timeline":"ไทม์ไลน์",Clock3] as const,
    [byKey("cases"), en ? "Work":"งาน",BriefcaseBusiness],
    admin && reviews ? ["/marketing-insights/ai",en ? "Approvals":"อนุมัติ",ClipboardCheck] as const :
      role === "agent" ? [byKey("expenses"),en ? "Expenses":"ค่าใช้จ่าย",ReceiptText] as const :
        [byKey("reports"),en ? "Reports":"รายงาน",FileText] as const,
  ] as const;
  const current = tabs.find(([href]) => href && (path === href || path.startsWith(href+"/")))?.[0];
  return <nav aria-label={en ? "Shortcuts":"เมนูด่วน"} className="dp-dock">
    {tabs.map(([href,label,Icon]) => href && (
      <Link key={href} href={href} prefetch={false} aria-current={current === href ? "page" : undefined}>
        {current === href && <motion.span aria-hidden className="dp-tab-mark" layoutId={reduce ? undefined : "dp-active-tab"} transition={{type:"spring", stiffness:410, damping:36}} />}
        <Icon size={21} strokeWidth={1.8} aria-hidden />{label}
      </Link>
    ))}
    <button type="button" onClick={openMenu} aria-haspopup="dialog" aria-expanded={expanded}>
      <LayoutGrid size={21} strokeWidth={1.8} aria-hidden />{en ? "Menu":"เมนู"}
    </button>
  </nav>;
}
