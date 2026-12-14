import type { Metadata } from "next";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getLocale, getTranslations } from "next-intl/server";
import { FieldHome, type MenuCard } from "@/components/field/field-home";
import type { Agent } from "@/lib/types";

export const metadata: Metadata = { title: "Field" };
export const dynamic = "force-dynamic";

export default async function FieldPage() {
  const profile = await requireProfile();
  const supabase = await createClient();

  const { data: agentRaw, error: agentError } = await supabase
    .from("agents")
    .select("id, agent_code, full_name, status")
    .eq("profile_id", profile.id)
    .maybeSingle();
  const agent = agentRaw as Pick<Agent, "id" | "agent_code" | "full_name" | "status"> | null;

  // Live counts scoped to the agent's active cases.
  let openCases = 0;
  let evidenceCount = 0;
  let timelineCount = 0;

  if (agent) {
    const { data: ca } = await supabase
      .from("case_agents")
      .select("cases(id, status)")
      .eq("agent_id", agent.id);

    const caseIds = (ca ?? [])
      .map((r: any) => r.cases)
      .filter((c: any) => c && c.status !== "closed" && c.status !== "cancelled")
      .map((c: any) => c.id as string);
    openCases = caseIds.length;

    if (caseIds.length > 0) {
      const [{ count: ev }, { count: tl }] = await Promise.all([
        supabase.from("evidence").select("id", { count: "exact", head: true }).in("case_id", caseIds),
        supabase.from("timeline_entries").select("id", { count: "exact", head: true }).in("case_id", caseIds),
      ]);
      evidenceCount = ev ?? 0;
      timelineCount = tl ?? 0;
    }
  }

  const en = (await getLocale()) === "en";
  const nav = await getTranslations("nav.items");
  const roles = await getTranslations("users.roles");
  const statuses = await getTranslations("status.agent");
  const name = (agent?.full_name || profile.full_name || "").trim().split(/\s+/)[0];
  const status = agentError ? null : agent?.status;
  const statusLabel = status && statuses.has(status) ? statuses(status)
    : agentError || agent ? (en ? "Status unavailable" : "ไม่พบข้อมูลสถานะ")
    : (en ? "No field profile" : "ยังไม่ผูกโปรไฟล์");

  const ops: MenuCard[] = [
    { icon: "layout-dashboard", label: nav("dashboard"), sub: "ภาพรวมวันนี้", accent: "hsl(var(--primary))", href: "/dashboard" },
    { icon: "radio", label: nav("field"), sub: "ปฏิบัติการ", accent: "hsl(var(--primary))", href: "/field/duty", active: true },
    { icon: "navigation", label: nav("gpsMonitor"), sub: "ตำแหน่งหน่วย", accent: "hsl(var(--status-moving))", href: "/gps-monitor" },
    { icon: "briefcase", label: nav("cases"), sub: openCases > 0 ? `${openCases} คดีเปิด` : "ไม่มีคดีเปิด", accent: "hsl(var(--prio-high))", href: "/cases" },
    { icon: "clock", label: nav("timeline"), sub: `${timelineCount} เหตุการณ์`, accent: "hsl(var(--prio-medium))", href: "/timeline" },
  ];
  const field: MenuCard[] = [
    { icon: "folder-lock", label: nav("evidence"), sub: `${evidenceCount} ไฟล์`, accent: "hsl(var(--prio-medium))", href: "/evidence" },
    // /reports redirects non-staff to "/" — only show it to admin/supervisor.
    { icon: "file-text", label: nav("reports"), sub: "รายงานคดี", accent: "hsl(var(--primary))", href: "/reports", roles: ["admin", "supervisor"] },
    { icon: "receipt", label: nav("expenses"), sub: "บันทึกค่าใช้จ่าย", accent: "hsl(var(--success))", href: "/expenses" },
    { icon: "wallet", label: nav("payroll"), sub: "รอบเดือนนี้", accent: "hsl(var(--status-online))", href: "/payroll" },
  ];

  const visibleFor = (cards: MenuCard[]) =>
    cards.filter((c) => !c.roles || c.roles.includes(profile.role));

  return (
    <FieldHome
      en={en}
      name={name}
      roleLabel={roles(profile.role)}
      code={agent?.agent_code}
      status={status}
      statusLabel={statusLabel}
      ops={visibleFor(ops)}
      field={visibleFor(field)}
    />
  );
}
