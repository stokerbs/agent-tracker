"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PrivacyCover } from "@/components/layout/pulse-navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Activity, ArrowLeft, Check, ChevronDown, ClipboardCheck, Clock3, Pause,
  RefreshCw, Search, ShieldCheck, Users,
} from "lucide-react";
import type { ReviewData } from "./review-types";

type Draft = ReviewData["drafts"][number];
type Decision = "approved" | "hold";
type Receipt = { status: Decision; decidedAt: string };
const states = ["pending", "approved", "hold"] as const;
const control = "min-h-11 rounded-xl px-3 py-2 text-sm font-medium transition-colors disabled:opacity-50";
const secondary = control + " border border-border bg-card hover:bg-muted";
const primary = control + " bg-primary text-primary-foreground hover:bg-primary/90";
const keyOf = (d: Draft) => JSON.stringify([d.id, d.revision]);

export function ReviewCenter({ data, en, requirePin = false }: { data: ReviewData; en: boolean; requirePin?: boolean }) {
  const [view, setView] = useState<"drafts" | "agents">("drafts");
  const [status, setStatus] = useState<Draft["status"]>("pending");
  const [role, setRole] = useState("");
  const [search, setSearch] = useState("");
  const [opened, setOpened] = useState("");
  const [confirm, setConfirm] = useState<Decision | null>(null);
  const [receipts, setReceipts] = useState<Record<string, Receipt>>({});
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const pinField = useRef<HTMLInputElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const warning = useRef<HTMLDivElement>(null);
  const confirmation = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) warning.current?.focus();
    else if (message) feedback.current?.focus();
  }, [message, error]);
  useEffect(() => {
    if (confirm) confirmation.current?.focus();
  }, [confirm]);
  const t = (th: string, english: string) => en ? english : th;
  const labels = {
    pending: t("รออนุมัติ", "Pending"),
    approved: t("อนุมัติแล้ว", "Approved"),
    hold: t("พักไว้", "On hold"),
  };
  const dates = new Intl.DateTimeFormat(en ? "en-GB" : "th-TH", {
    timeZone: "Asia/Bangkok", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  function stamp(value: string) {
    if (!Number.isFinite(Date.parse(value))) return t("ไม่ทราบเวลา", "Time unavailable");
    return <time dateTime={value} suppressHydrationWarning>{dates.format(new Date(value))}</time>;
  }
  const names = new Map(data.agents.map(a => [a.role, en ? a.en : a.name]));
  const drafts = data.drafts.map(d => {
    const receipt = receipts[keyOf(d)];
    return d.status === "pending" && receipt ? { ...d, ...receipt } : d;
  });
  const query = search.trim().toLowerCase();
  const filtered = drafts.filter(d => d.status === status && (!role || d.role === role) &&
    (!query || d.title.toLowerCase().includes(query) || d.body.toLowerCase().includes(query)));

  function reset() {
    setOpened("");
    setConfirm(null);
    setMessage("");
  }

  function showDrafts(next: Draft["status"], agent = "") {
    reset();
    setView("drafts");
    setStatus(next);
    setRole(agent);
    setSearch("");
  }

  async function decide(draft: Draft, decision: Decision) {
    const key = keyOf(draft);
    if (locked.current || error || data.paused || opened !== key || confirm !== decision ||
        draft.status !== "pending" || !(draft.score >= 90 && draft.score <= 100)) return;
    const input = pinField.current;
    if (requirePin && (!input || !input.reportValidity() || !/^[0-9]{4,6}$/.test(input.value))) return;
    locked.current = true;
    setBusy(true);
    const body = JSON.stringify({ id: draft.id, revision: draft.revision, decision, pin: requirePin ? input?.value : undefined });
    if (input) input.value = "";
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const result = await fetch("/marketing-insights/ai/decision", {
        method: "POST", credentials: "same-origin", mode: "same-origin", redirect: "error",
        cache: "no-store", signal: controller.signal, headers: { "Content-Type": "application/json" },
        body,
      });
      if (result.status === 409) {
        setError(t("สถานะหรือเนื้อหาของร่างเปลี่ยนแล้ว กรุณาโหลดข้อมูลล่าสุด",
          "The draft or decision changed. Reload the latest version."));
        return;
      }
      if (result.status === 401 || result.status === 403) {
        setError(requirePin
          ? t("ยืนยันสิทธิ์ไม่ได้ กรุณาโหลดใหม่และตรวจสอบบัญชีเจ้าของกับ PIN",
            "Could not verify access. Reload and check the owner account and PIN.")
          : t("กรุณาโหลดใหม่และตรวจสอบสิทธิ์บัญชีเจ้าของ",
            "Reload and check that you are signed in as the owner."));
        return;
      }
      if (result.status !== 200) throw new Error();
      const receipt = await result.json();
      if (receipt?.ok !== true || receipt.status !== decision ||
          typeof receipt.decidedAt !== "string" || !Number.isFinite(Date.parse(receipt.decidedAt))) throw new Error();
      setReceipts(prev => ({ ...prev, [key]: { status: decision, decidedAt: receipt.decidedAt } }));
      setOpened("");
      setMessage(labels[decision] + " · " + draft.title);
      locked.current = false;
    } catch {
      // The server may have committed the decision. Never retry a write here.
      setError(t("ยังยืนยันผลไม่ได้ กรุณาโหลดข้อมูลใหม่เพื่อตรวจสอบสถานะก่อน",
        "Could not confirm the result. Reload to check the saved status first."));
    } finally {
      window.clearTimeout(timeout);
      setBusy(false);
      setConfirm(null);
    }
  }

  return (
    <section data-sentry-block="" className="mx-auto mb-6 max-w-5xl space-y-4 text-foreground [overflow-wrap:anywhere]">
      <div className="dp-review-tools">
        <Link href="/marketing-insights" prefetch={false} className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={16} aria-hidden /> Marketing Insights
        </Link>
        <PrivacyCover />
        <ThemeToggle />
        <button type="button" data-action="refresh" disabled={busy} onClick={() => window.location.reload()}
          className={secondary + " flex shrink-0 items-center gap-2"} aria-label={t("โหลดข้อมูลใหม่", "Reload data")}>
          <RefreshCw size={16} aria-hidden /><span className="hidden sm:inline">{t("โหลดใหม่", "Reload")}</span>
        </button>
      </div>
      <header className="overflow-hidden dp-review-hero p-4 text-white sm:p-6">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-[#e4dece]">
          <Activity size={18} className="text-[#e1a337]" aria-hidden /> Detective Pulse
        </div>
        <h1 className="my-2 text-3xl font-semibold tracking-tight sm:text-4xl">AI Marketing</h1>
        <div className="flex items-start gap-2 text-xs leading-relaxed text-[#e4dece]">
          <Clock3 size={14} className="mt-0.5 shrink-0" aria-hidden />
          <span>{t("ข้อมูล ณ", "As of")} {stamp(data.asOf)} · {t("เวลาไทย", "Bangkok")}</span>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {states.map(s => <button key={s} type="button" data-status={s} disabled={busy}
            aria-pressed={view === "drafts" && status === s} onClick={() => showDrafts(s)}
            className="rounded-xl border border-white/15 bg-white/5 px-2 py-3 text-left hover:bg-white/10 aria-pressed:border-primary aria-pressed:bg-primary/10 sm:px-4">
            <span className="block text-xs text-zinc-200 sm:text-sm">{labels[s]}</span>
            <span className="mt-1 block text-2xl font-semibold tabular-nums">{drafts.filter(d => d.status === s).length}</span>
          </button>)}
        </div>
      </header>

      <nav aria-label={t("เลือกมุมมอง", "Select view")} className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
        {(["drafts", "agents"] as const).map(tab => <button key={tab} type="button" data-view={tab}
          aria-pressed={view === tab} disabled={busy} onClick={() => { reset(); setView(tab); }}
          className={control + " flex flex-wrap items-center justify-center gap-1.5 px-1 text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"}>
          {tab === "drafts" ? <><ClipboardCheck size={17} aria-hidden />{t("ศูนย์อนุมัติ", "Approvals")}</>
            : <><Users size={17} aria-hidden />{t("ผลงานทีม", "Agents")} · {data.agents.length}</>}
        </button>)}
      </nav>
      {data.paused && <p role="status" className="rounded-xl border border-border p-3 text-sm">
        {t("ระบบพักการอนุมัติชั่วคราว อ่านร่างได้ตามปกติ", "Decisions are paused. Drafts are available to read.")}
      </p>}
      {error && <div role="alert" tabIndex={-1} ref={warning} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/50 p-3 text-sm">
        {error}<button type="button" onClick={() => window.location.reload()} className={secondary}>{t("โหลดข้อมูลใหม่", "Reload data")}</button>
      </div>}
      {view === "agents" ? (
        <div className="grid items-start gap-3 md:grid-cols-2">
          {data.agents.map((a, index) => {
            const work = en ? a.workEn : a.work;
            const pending = drafts.filter(d => d.role === a.role && d.status === "pending").length;
            return <article key={a.role} data-agent={a.role} className="rounded-2xl border border-border bg-card p-4">
              <h2 className="flex items-center gap-3 font-semibold">
                <span className="font-mono text-xs text-muted-foreground">{String(index + 1).padStart(2, "0")}</span>
                {names.get(a.role)}
              </h2>
              <ul className="mt-3 space-y-2 text-sm leading-relaxed">
                {work.map((line, i) => <li key={i} className="whitespace-pre-wrap border-l-2 border-primary/40 pl-3">{line}</li>)}
                {!work.length && <li className="text-muted-foreground">{t("ยังไม่มีข้อมูลผลงาน", "No activity data available")}</li>}
              </ul>
              {pending > 0 && <button type="button" className={secondary + " mt-3 w-full"} onClick={() => showDrafts("pending", a.role)}>
                {t("ดูร่างรออนุมัติ", "Review pending drafts")} · {pending}
              </button>}
            </article>;
          })}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex gap-2 text-sm leading-relaxed text-muted-foreground">
            <ShieldCheck size={18} aria-hidden className="mt-0.5 shrink-0 text-primary" />
            <p>{t("อนุมัติเนื้อหาภายในเท่านั้น ไม่มีการส่งหรือเผยแพร่อัตโนมัติ",
              "Approval is for internal review only. Nothing is sent or published automatically.")}
              {data.withheld > 0 && <span className="block">{t("ร่างที่ยังไม่เปิดให้อนุมัติ", "Drafts withheld from review")} · {data.withheld}</span>}
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <select data-filter="agent" aria-label={t("กรองตามผู้จัดทำ", "Filter by agent")} value={role} disabled={busy}
              onChange={e => { reset(); setRole(e.target.value); }}
              className="min-h-11 w-full min-w-0 rounded-xl border border-border bg-card px-3 text-base">
              <option value="">{t("ผู้จัดทำทั้งหมด", "All agents")}</option>
              {data.agents.map(a => <option key={a.role} value={a.role}>{names.get(a.role)}</option>)}
            </select>
            <label className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3">
              <Search size={16} className="shrink-0 text-muted-foreground" aria-hidden />
              <input type="search" value={search} autoComplete="off" disabled={busy} spellCheck={false}
                aria-label={t("ค้นหาร่าง", "Search drafts")} placeholder={t("ค้นหาชื่อหรือข้อความ", "Search title or text")}
                onChange={e => { reset(); setSearch(e.target.value); }}
                className="min-w-0 flex-1 bg-transparent text-base" />
            </label>
          </div>
          <h2 className="pt-1 font-semibold">{labels[status]} · {filtered.length}</h2>
          <div role="status" aria-live="polite" tabIndex={-1} ref={feedback}>
            {message && <p className="flex items-start gap-2 rounded-xl border border-emerald-500/40 p-3 text-sm">
              <Check className="shrink-0 text-emerald-500" size={18} aria-hidden />{message}
            </p>}
          </div>
          {!filtered.length && <div className="rounded-2xl border border-dashed border-border p-5 text-center text-sm text-muted-foreground">
            {t("ไม่มีร่างในมุมมองนี้", "No drafts in this view")}
            {(role || search) && <button type="button" onClick={() => showDrafts(status)} className={secondary + " mx-auto mt-3 block"}>
              {t("ล้างตัวกรอง", "Clear filters")}
            </button>}
          </div>}
          {filtered.map(d => {
            const key = keyOf(d);
            const expanded = key === opened;
            const canDecide = d.status === "pending" && !data.paused && !error && d.score >= 90 && d.score <= 100;
            return <article key={key} data-draft={d.id} className="rounded-2xl border border-border bg-card">
              <button type="button" aria-expanded={expanded} disabled={busy}
                onClick={() => { reset(); setOpened(expanded ? "" : key); }}
                className="flex w-full items-center justify-between gap-3 rounded-2xl p-4 text-left hover:bg-muted/50">
                <span className="min-w-0">
                  <span className="mb-1 flex flex-wrap items-center gap-x-2 text-xs leading-relaxed text-muted-foreground">
                    <span>{names.get(d.role)}</span><span className="tabular-nums">QA {d.score}/100</span>
                  </span>
                  <span className="block font-medium leading-relaxed">{d.title}</span>
                  {d.decidedAt && <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                    {labels[d.status]} · {stamp(d.decidedAt)} · {t("เวลาไทย", "Bangkok")}
                  </span>}
                </span>
                <ChevronDown size={18} aria-hidden className={expanded ? "shrink-0 rotate-180" : "shrink-0"} />
              </button>
              {expanded && <div className="space-y-4 border-t border-border p-4">
                <div className="whitespace-pre-wrap text-base leading-relaxed">{d.body}</div>
                {canDecide && (confirm ? (
                  <div role="group" aria-label={t("ยืนยันการตัดสินใจ", "Confirm decision")} aria-busy={busy} tabIndex={-1} ref={confirmation} className="space-y-3 rounded-xl bg-muted p-3">
                    <p className="text-sm font-semibold">{confirm === "approved" ? t("ยืนยันอนุมัติร่างนี้หรือไม่", "Approve this draft?") : t("ยืนยันพักร่างนี้หรือไม่", "Hold this draft?")}</p>
                    <p className="text-sm">{d.title}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{t("บันทึกเฉพาะร่างฉบับนี้ ไม่มีการส่งหรือเผยแพร่", "Only this version will be recorded. Nothing will be sent or published.")}</p>
                    {requirePin && <label className="block text-sm">
                      {t("PIN ของแอป · 4–6 หลัก", "App PIN · 4–6 digits")}
                      <input data-pin="" ref={pinField} type="password" inputMode="numeric" autoComplete="off"
                        required minLength={4} maxLength={6} pattern="[0-9]{4,6}" disabled={busy} spellCheck={false}
                        className="mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-border bg-card px-3 text-base tracking-widest" />
                    </label>}
                    <button type="button" data-action="confirm" disabled={busy} className={primary + " w-full"} onClick={() => decide(d, confirm)}>
                      {busy ? t("กำลังบันทึก…", "Saving…") : confirm === "approved" ? t("ยืนยันอนุมัติ", "Confirm approval") : t("ยืนยันพักร่าง", "Confirm hold")}
                    </button>
                    <button type="button" data-action="cancel" disabled={busy} className={secondary + " w-full"} onClick={() => setConfirm(null)}>{t("ยกเลิก", "Cancel")}</button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" data-action="hold" className={secondary + " flex items-center justify-center gap-1"} onClick={() => setConfirm("hold")}>
                      <Pause size={15} aria-hidden />{t("พักร่าง", "Hold")}
                    </button>
                    <button type="button" data-action="approve" className={primary + " flex items-center justify-center gap-1"} onClick={() => setConfirm("approved")}>
                      <Check size={16} aria-hidden />{t("อนุมัติ", "Approve")}
                    </button>
                  </div>
                ))}
              </div>}
            </article>;
          })}
        </div>
      )}
    </section>
  );
}
