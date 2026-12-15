import "server-only";
import { headers } from "next/headers";
import { Preflight } from "./PreflightPanel";
import { summary } from "./google-summary";

import { ConnectAnalytics } from "./ConnectAnalytics";
import { ownerToken } from "./ga-store";

type Props={en:boolean,actor:string,paused:boolean,hasPin:boolean};
export async function GoogleReports({en,actor,paused,hasPin}:Props){
  const h=await headers();
  const jwt=h.get("x-vercel-oidc-token") || process.env.VERCEL_OIDC_TOKEN;
  if(paused)return null;
  const ga=await ownerToken(actor);
  const r=await summary(process.env.DP_GOOGLE_REPORTS_V1,jwt,Date.now(),ga.token??null,"review");
  const t=(th:string,english:string)=>en?english:th;
  const labels={
    setup:t("รอเชื่อมต่อบัญชี","Awaiting configuration"),
    identity:t("ยังยืนยันตัวตนแอปกับ Google ไม่ได้","App identity unavailable"),
    denied:t("Google ปฏิเสธสิทธิ์อ่านรายงาน","Read access denied"),
    quota:t("ถึงขีดจำกัดการอ่าน ลองใหม่ภายหลัง","Quota reached. Try later."),
    mismatch:t("ข้อมูลบัญชีหรือรายงานไม่ตรง ระงับการแสดงผล","Account or report mismatch"),
    partial:t("รายงานไม่ครบ จึงยังไม่แสดงยอด","Incomplete report"),
    empty:t("เชื่อมต่อแล้ว ยังไม่มีแถวข้อมูลในช่วงนี้","Connected · No rows in this period"),
    unavailable:t("อ่านรายงานไม่ได้ ลองใหม่ภายหลัง","Report unavailable. Try later.")
  };
  function card(title:string,result:typeof r.ga,keys:string[]){
    return <div className="rounded-xl border border-border bg-background/60 p-3">
      <h3 className="mb-2 text-sm font-semibold">{title}</h3>
      {result.state==="ok"?<dl className="space-y-1">{keys.map((key,i)=>{
        const v=result.values[i];
        return <div key={key} className="flex justify-between gap-2 text-sm">
          <dt className="text-muted-foreground">{key}</dt>
          <dd className="font-medium tabular-nums">{v==null?"—":v.toLocaleString(en?"en-US":"th-TH",{maximumFractionDigits:2})}</dd>
        </div>;
      })}</dl>:<p className="text-sm text-muted-foreground">{labels[result.state]}</p>}
    </div>;
  }
  return <details data-sentry-block="" className="mx-auto mb-4 max-w-5xl rounded-xl border border-border bg-card p-4" open>
    <summary className="cursor-pointer font-medium">{t("รายงานจาก Google","Google reports")} · {t("อ่านอย่างเดียว","Read only")}</summary>
    <p className="my-2 text-xs text-muted-foreground">{r.start} – {r.end} · {t("เวลาไทย รวมวันนี้ ข้อมูลอาจล่าช้า","Bangkok, including today. Data may lag.")}</p>
    <ConnectAnalytics en={en} hasPin={hasPin} state={ga.state} confirmed={r.ga.state==="ok"||r.ga.state==="empty"} />
    <div className="grid gap-3 sm:grid-cols-2">
      {card("GA4",r.ga,[t("การดูหน้าเว็บ","Page views"),t("ส่งแบบฟอร์มสำเร็จ","Lead events"),t("คลิกติดต่อ","Contact clicks")])}
      {card("Google Ads",r.ads,[t("การแสดงผล","Impressions"),t("คลิก","Clicks"),t("ค่าโฆษณา (บาท)","Ad cost (THB)")])}
    </div>
    <p className="mt-2 text-xs text-muted-foreground">{t("— หมายถึงไม่มีค่าที่รายงาน แยกจาก CSV และไม่นับการคลิกเป็นลูกค้า","— means unreported. Separate from CSV. Clicks are not customers.")}</p>
    <Preflight en={en} data={"review" in r ? r.review : null} />
  </details>;
}
