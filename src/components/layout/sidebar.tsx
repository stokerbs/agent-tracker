"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, ClipboardCheck, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "framer-motion";
import type { UserRole } from "@/lib/types";
import { navForRole } from "./nav-config";
import { NavIcon } from "./icon";

export function SidebarNav({role, onNavigate, reviews = false}: {
  role: UserRole; onNavigate?: () => void; reviews?: boolean;
}) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const en = useLocale() === "en";
  const [search,setSearch] = useState("");
  const reduce = useReducedMotion();
  const q = search.trim().toLowerCase();
  const sections = navForRole(role).map(group => ({
    ...group, items: group.items.filter(i => !q ||
      [t("items."+i.labelKey),i.labelKey,t("sections."+group.sectionKey),i.href].join(" ").toLowerCase().includes(q))
  })).filter(s=>s.items.length);
  const shortcut = role === "admin" && reviews && (!q || "ai marketing approvals อนุมัติ การตลาด".includes(q));
  const label = en ? "Search menus" : "ค้นหาเมนู";
  return <div className="dp-side">
    <Link href="/dashboard" onClick={onNavigate} prefetch={false} className="dp-logo">
      <span><Activity size={23} aria-hidden /></span><b>Detective <em>Pulse</em></b>
    </Link>
    <label className="dp-filter">
      <Search size={16} aria-hidden />
      <input type="search" aria-label={label} placeholder={label} value={search} onChange={e=>setSearch(e.target.value)} />
    </label>
    <nav className="scrollbar-thin" aria-label={en ? "All menus" : "เมนูทั้งหมด"} key={q}>
      {shortcut && <Link prefetch={false} href="/marketing-insights/ai" onClick={onNavigate} className="dp-pin">
        <ClipboardCheck size={19} aria-hidden />{en ? "AI approvals" : "ศูนย์อนุมัติ AI"}
      </Link>}
      {!shortcut && !sections.length && <p role="status">{en ? "No matches" : "ไม่พบเมนู"}</p>}
      {sections.map(section => <div key={section.sectionKey}>
        <p>{t("sections."+section.sectionKey)}</p>
        {section.items.map(item => {
          const exact = pathname === item.href;
          const active = exact || (pathname.startsWith(item.href + "/") && !section.items.some(
            other => other.href.length > item.href.length && (pathname === other.href || pathname.startsWith(other.href+"/"))));
          return <Link key={item.href} href={item.href} onClick={onNavigate} aria-current={active ? "page":undefined}>
            {active && <motion.span aria-hidden className="dp-side-mark" layoutId={reduce ? undefined : onNavigate ? "drawer-tab" : "desktop-tab"} transition={{type:"spring",stiffness:400,damping:37}} />}
            <NavIcon name={item.icon} className="h-[18px] w-[18px] shrink-0" />
            <span>{t("items."+item.labelKey)}</span>
          </Link>;
        })}
      </div>)}
    </nav>
  </div>;
}
