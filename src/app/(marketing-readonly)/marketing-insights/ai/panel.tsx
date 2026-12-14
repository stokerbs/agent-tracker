import { Activity, CalendarClock, ChevronDown, ShieldCheck, Users } from "lucide-react";
import Link from "next/link";
import { today, type Plan } from "./plan";

const box = "overflow-hidden rounded-2xl border border-border bg-card";
const small = "text-xs leading-relaxed text-muted-foreground";

export function MarketingPanel({plan, en, embedded=false}: {plan: Plan; en: boolean; embedded?:boolean}) {
  const i = en ? 1 : 0;
  const t = (th: string, english: string) => en ? english : th;
  const now = Date.now();
  const slots = today(plan, now);
  const date = new Intl.DateTimeFormat(en ? "en-GB" : "th-TH", {
    day: "numeric", month: "short", timeZone: "Asia/Bangkok",
  }).format(now);
  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-8 text-foreground">
      {!embedded && <>
      <Link href="/marketing-insights" prefetch={false} className="inline-flex min-h-10 items-center text-sm text-muted-foreground hover:text-foreground">← Marketing Insights</Link>
      <header className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#111318] p-5 text-white sm:p-7">
        <div className="absolute inset-y-5 left-0 w-1 rounded-r bg-rose-500" />
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-widest text-zinc-300">
          <span className="flex items-center gap-2"><Activity size={17} className="text-rose-400"/> Detective Pulse</span>
          <span className="rounded-full border border-white/20 px-3 py-1 font-normal tracking-normal">{t("อ่านอย่างเดียว","Read only")}</span>
        </div>
        <h1 className="my-3 text-3xl font-semibold tracking-tight sm:text-4xl">AI Marketing</h1>
        <p className="text-sm leading-relaxed text-zinc-300">
          {t("แสดงแผนงานเท่านั้น ยังไม่เชื่อมผลการทำงานและยอดขาย","Schedule only. Activity and sales data are not connected.")}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 sm:grid-cols-4">
          {[
            [t("ทีมการตลาด","Team"), plan.team.length + t(" บทบาท"," roles")],
            [t("แผนวันนี้","Planned today"), slots.length + t(" รอบ"," slots")],
            [t("เริ่มตามแผน","First slot"), slots[0].time],
            [t("รอบสุดท้าย","Last slot"), slots[slots.length-1].time],
          ].map(([label, value]) => <div key={label}><div className="text-xs text-zinc-400">{label}</div>
            <div className="mt-1 text-xl font-semibold tabular-nums">{value}</div></div>)}
        </div>
      </header>
      </>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className={box}>
          <div className="p-4">
            <h2 className="flex items-center gap-2 font-semibold"><CalendarClock size={18} className="text-rose-500"/>{t("ตารางงาน","Schedule")} · {date}</h2>
            <p className={small}>{t("เวลาไทย · แตะเพื่อดูผู้รับผิดชอบ","Bangkok time · Expand a slot to see the team")}</p>
          </div>
          {slots.map(slot => <details key={slot.time} data-slot={slot.time} className="border-t border-border">
            <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 px-3 py-3 text-sm sm:px-4">
              <span className="font-mono text-xs text-muted-foreground">{slot.time}</span>
              <span className="flex-1">{slot.title[i]}</span>
              <ChevronDown size={14} aria-hidden="true"/>
            </summary>
            <p className={small + " px-4 pb-3"}>{slot.roles.map(id => plan.team[id][i]).join(" · ")}</p>
          </details>)}
        </section>
        <section className={box}>
          <div className="p-4">
            <h2 className="flex items-center gap-2 font-semibold"><Users size={18} className="text-rose-500"/>{t("ทีมการตลาด","Marketing team")}</h2>
            <p className={small}>{t("หน้าที่และจำนวนรอบตามแผนวันนี้","Responsibilities and planned slots today")}</p>
          </div>
          {plan.team.map((role,j) => <div key={j} data-role={j} className="flex items-center gap-3 border-t border-border px-4 py-3">
            <span className="font-mono text-xs text-muted-foreground">{String(j+1).padStart(2,"0")}</span>
            <div className="min-w-0 flex-1"><div className="text-sm font-medium">{role[i]}</div>
              <div className={small}>{role[i+2]}</div></div>
            <span className="shrink-0 text-xs tabular-nums">{slots.filter(s => s.roles.includes(j)).length} {t("รอบ","slots")}</span>
          </div>)}
        </section>
      </div>
      <footer className={box + " flex items-start gap-3 p-4"}>
        <ShieldCheck className="shrink-0 text-rose-500" size={20} />
        <div className={small}>{plan.notes.map((note,j) => <p key={j}>{note[i]}</p>)}</div>
      </footer>
    </div>
  );
}
