"use client";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { ChartNoAxesCombined, CheckCircle2 } from "lucide-react";

type Props={
  en:boolean, hasPin:boolean,
  state:"start"|"setup"|"connected"|"storage"|"retry", confirmed:boolean
};
export function ConnectAnalytics({en,hasPin,state,confirmed}:Props){
  const result=useSearchParams().get("ga");
  const t=(th:string,english:string)=>en?english:th;
  const ready=state==="connected"&&confirmed;
  const [busy,setBusy]=useState(false);
  const [failure,setFailure]=useState("");
  async function begin(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(busy)return;
    const form=e.currentTarget;
    const body=new URLSearchParams({intent:"connect",pin:String(new FormData(form).get("pin")??"")});
    form.reset();
    setBusy(true);
    setFailure("");
    try{
      const r=await fetch("/marketing-insights/ai/google",{method:"POST",body,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000)});
      if(r.status===403){setFailure(t("ตรวจสอบ PIN ของแอปอีกครั้ง","Check your app PIN"));setBusy(false);return;}
      if(!r.ok)throw Error();
      const url=new URL((await r.json()).url);
      if(url.origin!=="https://accounts.google.com"||url.pathname!=="/o/oauth2/v2/auth")throw Error();
      window.location.assign(url.href);
    }catch{setBusy(false);setFailure(t("เริ่มการเชื่อมต่อไม่ได้ โปรดโหลดหน้าใหม่","Unable to start. Reload this page."));}
  }
  const warning=result==="cancelled"?t("คุณยกเลิกการเชื่อมต่อ","Connection cancelled"):
    result==="pin"?t("ตรวจสอบ PIN ของแอปอีกครั้ง","Check your app PIN"):
    result==="account"?t("ยืนยันสตรีมเว็บไม่ได้ โปรดเลือกบัญชีที่ดู GA4 ของ detectivepulse.com ได้","Stream check failed. Choose an account with access to this site's GA4 property."):
    result==="storage"||state==="storage"?t("ระบบจัดเก็บไม่พร้อม โปรดลองใหม่ภายหลัง","Storage unavailable. Try later."):
    state==="setup"?t("ยังไม่ได้ตั้งค่า OAuth ฝั่งเซิร์ฟเวอร์","Server configuration pending"):
    result==="retry"||state==="retry"?t("ตรวจสิทธิ์ไม่สำเร็จ ลองโหลดหน้าใหม่หรือเชื่อมอีกครั้ง","Access unavailable. Reload or reconnect."):"";
  return <section className="mb-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3 sm:p-4" aria-label="Google Analytics">
    <div className="flex items-center gap-2 text-sm font-semibold">
      {ready?<CheckCircle2 aria-hidden size={18} className="text-emerald-400" />:<ChartNoAxesCombined aria-hidden size={18} className="text-amber-500" />}
      {ready?t("เชื่อม Google Analytics แล้ว","Google Analytics connected"):"Google Analytics"} · detectivepulse.com
    </div>
    {warning&&<p role="status" className="mt-2 text-sm text-amber-500">{warning}</p>}
    {!ready&&state!=="storage"&&state!=="setup"&&<>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {t("เลือกบัญชีที่ดู GA4 ของเว็บไซต์นี้ได้ Google ขอสิทธิ์อ่าน Analytics ที่บัญชีนั้นเข้าถึง แอปดึงเฉพาะยอดรวมของเว็บนี้และเก็บโทเคนเข้ารหัสเพื่ออ่านรายงานครั้งถัดไป","Choose a Google account with GA4 access. Google grants read access to Analytics for that account. The app queries only this site’s totals and stores an encrypted token to refresh reports.")}
      </p>
      {failure&&<p role="alert" className="mt-2 text-sm text-amber-500">{failure}</p>}
      <form onSubmit={begin} method="post" action="/marketing-insights/ai/google" className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
        <input type="hidden" name="intent" value="connect" />
        {hasPin&&<label className="grid gap-1 text-sm">{t("PIN ของแอป","App PIN")}
          <input type="password" name="pin" autoComplete="off" inputMode="numeric" required minLength={4} maxLength={6} pattern="[0-9]{4,6}"
            className="min-h-11 w-full rounded-lg border bg-background px-3 text-base sm:w-36" />
        </label>}
        <button type="submit" disabled={busy} aria-busy={busy} className="min-h-11 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300 focus-visible:outline focus-visible:outline-2 disabled:opacity-60">
          {busy?t("กำลังเปิด Google…","Opening Google…"):t("เชื่อมต่อ Google Analytics","Connect Google Analytics")}
        </button>
      </form>
    </>}
    {(state==="connected"||state==="retry")&&<a className="mt-2 inline-block text-xs underline" href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">
      {t("จัดการหรือเพิกถอนสิทธิ์ใน Google","Manage or revoke access in Google")}
    </a>}
  </section>;
}
