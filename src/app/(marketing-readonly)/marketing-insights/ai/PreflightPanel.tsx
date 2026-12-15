import type { PreflightResult } from "./preflight";

export function Preflight({data,en}:{data?:PreflightResult|null,en:boolean}){
  if(!data)return null;
  const t=(th:string,english:string)=>en?english:th;
  const status={
    ok:t("ตรงตามแผน","Matches plan"),
    review:t("ตรวจการตั้งค่า","Review settings"),
    unknown:t("ยังยืนยันไม่ได้","Unconfirmed"),
    missing:t("ไม่พบ","Not found"),
  };
  const checks=[
    [t("ลิงก์ GA4 กับ Ads และปิดโฆษณาเฉพาะบุคคล","GA4 linked to Ads with personalization off"),data.link],
    ["GA4 · generate_lead",data.leadKey],
    ["GA4 · contact_click",data.contactKey],
    [t("Ads · ฟอร์มจากแท็กโดยตรง หลัก นับหนึ่งครั้ง","Ads · direct website form primary, count once"),data.directAction],
    [t("Ads · generate_lead จาก GA4 รอง นับหนึ่งครั้ง","Ads · imported GA4 generate_lead secondary, count once"),data.leadAction],
    [t("Ads · contact_click รอง นับหนึ่งครั้ง","Ads · contact_click secondary, count once"),data.contactAction],
  ] as const;
  const c=data.campaigns;
  return <details className="mt-3 rounded-xl border border-border p-3 text-sm" data-sentry-block="">
    <summary className="cursor-pointer font-medium">{t("ตรวจก่อนเปิดโฆษณา · อ่านอย่างเดียว","Ad preflight · Read only")}</summary>
    <dl className="mt-2 divide-y divide-border">
      {checks.map(([label,s])=><div key={label} className="flex flex-wrap justify-between gap-1 py-2">
        <dt>{label}</dt><dd className={s==="ok"?"font-medium":"text-muted-foreground"}>{status[s]}</dd>
      </div>)}
      <div className="flex flex-wrap justify-between gap-1 py-2">
        <dt>{t("แคมเปญเปิด / พัก / นำออก","Enabled / paused / removed")}</dt>
        <dd>{c?[c.enabled,c.paused,c.removed].join(" / "):status.unknown}</dd>
      </div>
      <div className="flex flex-wrap justify-between gap-1 py-2">
        <dt>{t("ค่าสื่อเดือนนี้ถึงวันนี้ · บาท","Month to date · THB")}</dt>
        <dd>{data.mtdThb==null?status.unknown:data.mtdThb.toLocaleString(en?"en-US":"th-TH",{maximumFractionDigits:6})}</dd>
      </div>
    </dl>
    <p className="text-xs leading-relaxed text-muted-foreground">{t(
      "หน้านี้ตรวจการตั้งค่า ยังไม่ยืนยันว่าแท็ก Ads ได้รับเหตุการณ์จริง เฉพาะบัญชีที่เชื่อม เวลาไทย ข้อมูลอาจล่าช้า ยังต้องตรวจการส่งเหตุการณ์จริง การระบุที่มา เป้าหมายเฉพาะแคมเปญ การชำระเงิน และงบซ้ำก่อนเปิด",
      "Settings only. This does not verify receipt of a direct Ads event. Linked account only, Bangkok time. Data may lag. Check event delivery, attribution, campaign goals, billing and overlapping spend before launch."
    )}</p>
  </details>;
}
