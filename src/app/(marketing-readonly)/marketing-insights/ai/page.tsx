import { Suspense } from "react";
import { GoogleReports } from "./GoogleReports";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { requireRole } from "@/lib/auth";
import { AppLockProvider } from "@/components/layout/app-lock";
import { enabledHere } from "./access";
import { decodePlan } from "./plan";
import { MarketingPanel } from "./panel";
import { ReviewCenter } from "./ReviewCenter";
import { getReviews, pinRequired, reviewKey } from "./reviews";
import { accountReference } from "./policy";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const metadata = { title: "AI Marketing", robots: { index: false, follow: false } };

export default async function MarketingTeamPage() {
  if (!(await enabledHere())) notFound();
  const admin = await requireRole(["admin"]);
  const plan = decodePlan(process.env.DP_MARKETING_PLAN_V1);
  if (!admin.is_active || !plan) notFound();
  const hasPin = await pinRequired(admin.id).catch(()=>null);
  if (hasPin===null) notFound();
  const en = (await getLocale()) === "en";
  const live = !!reviewKey();
  const data = live ? await getReviews(admin.id).catch(()=>false as const) : null;
  return (
    <AppLockProvider hasPin={hasPin}>
      <main className="min-h-screen bg-background p-4 sm:p-6 lg:p-7">
        {data ? <>
          <Suspense fallback={null}><GoogleReports en={en} actor={admin.id} paused={data.paused} hasPin={hasPin} /></Suspense>
          <ReviewCenter data={data} en={en} requirePin={hasPin} />
          <details className="mx-auto max-w-5xl rounded-xl border border-border p-3">
            <summary className="min-h-11 cursor-pointer py-2 font-medium">{en ? "Team and daily schedule" : "ทีมและตารางงานประจำวัน"}</summary>
            <MarketingPanel plan={plan} en={en} embedded />
          </details>
        </> : <>
          {live && <aside data-sentry-block="" className="mx-auto mb-4 max-w-5xl rounded-xl border border-border bg-card p-4 text-sm">
            {data===false ? (en ? "Review center unavailable. Reload later." : "ยังอ่านศูนย์อนุมัติไม่ได้ โปรดลองโหลดใหม่ภายหลัง")
              : (en ? "Private drafts are available to the linked owner only." : "เฉพาะบัญชีเจ้าของที่เชื่อมแล้วจึงจะเห็นร่างและอนุมัติได้")}
            <div className="mt-1 break-all text-xs text-muted-foreground">
              {en ? "Account reference" : "รหัสอ้างอิงบัญชี"} · <code>{accountReference(admin.id)}</code>
            </div>
          </aside>}
          <MarketingPanel plan={plan} en={en} />
        </>}
      </main>
    </AppLockProvider>
  );
}
