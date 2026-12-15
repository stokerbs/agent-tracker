import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";

type Check = "ok" | "missing" | "review" | "unknown";
export type PreflightResult = {
  link: Check;
  leadKey: Check;
  contactKey: Check;
  leadAction: Check;
  directAction: Check;
  contactAction: Check;
  campaigns: {enabled:number; paused:number; removed:number} | null;
  mtdThb: number | null;
};
type Context = {
  property:string;
  customer:string;
  gaGet?:(suffix:"googleAdsLinks"|"keyEvents")=>Promise<unknown>;
  search?:(query:string)=>Promise<unknown[]>;
  today:string;
};

// Google Analytics Admin v1beta properties.googleAdsLinks.list and keyEvents.list.
// Google Ads v26 fields/conversion_action, fields/customer and fields/campaign.
// A partial page is never evidence that the desired link or action is absent.
const complete = {nextPageToken:z.literal("").optional(), error:z.never().optional()};
const links = z.object({...complete, googleAdsLinks:z.array(z.object({
  name:z.string(), customerId:z.string().regex(/^\d{10}$/),
  adsPersonalizationEnabled:z.boolean().optional(),
}))});
const keys = z.object({...complete, keyEvents:z.array(z.object({
  name:z.string(), eventName:z.string().min(1),
}))});
const actionRows = z.array(z.object({conversionAction:z.object({
  id:z.string().regex(/^\d+$/).optional(), category:z.string().optional(),
  status:z.enum(["ENABLED","HIDDEN","REMOVED"]),
  type:z.string().min(1),
  primaryForGoal:z.boolean().optional(),
  countingType:z.string().optional(),
  googleAnalytics4Settings:z.object({
    eventName:z.string().min(1), propertyId:z.string().regex(/^\d+$/),
  }).optional(),
})}));
const inventory = z.array(z.object({campaign:z.object({
  status:z.enum(["ENABLED","PAUSED","REMOVED"]), id:z.string().regex(/^\d+$/),
})}));
const cost = z.array(z.object({
  customer:z.object({id:z.string()}),
  metrics:z.object({costMicros:z.string().regex(/^\d+$/)}),
})).length(1);

function once<T>(matches:T[],check:(x:T)=>boolean):Check {
  if(!matches.length)return "missing";
  return matches.length===1 && check(matches[0]) ? "ok" : "review";
}

// The caller supplies scoped readers only after validating the property, stream,
// customer, currency and time zone. Never return Google strings or error bodies.
export async function preflight(ctx:Context):Promise<PreflightResult>{
  const out:PreflightResult={link:"unknown",leadKey:"unknown",contactKey:"unknown",
    leadAction:"unknown",directAction:"unknown",contactAction:"unknown",campaigns:null,mtdThb:null};
  const {gaGet,search,property,customer,today}=ctx;
  if(!/^\d{6,15}$/.test(property)||!/^\d{10}$/.test(customer)||
    !/^\d{4}-\d\d-\d\d$/.test(today)||!Number.isFinite(Date.parse(today))||
    new Date(today).toISOString().slice(0,10)!==today)return out;
  const prefix="properties/"+property+"/";
  const month=today.slice(0,8)+"01";
  await Promise.allSettled([
    (async()=>{
      if(!gaGet)return;
      const rows=links.parse(await gaGet("googleAdsLinks")).googleAdsLinks;
      if(rows.some(r=>!r.name.startsWith(prefix+"googleAdsLinks/")))return;
      const matched=rows.filter(r=>r.customerId===customer);
      if(matched.length===1 && matched[0].adsPersonalizationEnabled===undefined)return;
      out.link=once(matched,r=>r.adsPersonalizationEnabled===false);
    })(),
    (async()=>{
      if(!gaGet)return;
      const rows=keys.parse(await gaGet("keyEvents")).keyEvents;
      if(rows.some(r=>!r.name.startsWith(prefix+"keyEvents/")))return;
      const key=(name:string)=>once(rows.filter(r=>r.eventName===name),()=>true);
      out.leadKey=key("generate_lead");
      out.contactKey=key("contact_click");
    })(),
    (async()=>{
      if(!search)return;
      const rows=actionRows.parse(await search(
        "SELECT conversion_action.id, conversion_action.category, conversion_action.status, conversion_action.type, conversion_action.primary_for_goal, "+
        "conversion_action.counting_type, conversion_action.google_analytics_4_settings.property_id, "+
        "conversion_action.google_analytics_4_settings.event_name FROM conversion_action "+
        "WHERE conversion_action.status IN ('ENABLED','HIDDEN','REMOVED')"
      )).map(r=>r.conversionAction).filter(r=>r.status!=="REMOVED");
      if(rows.some(r=>r.type==="UNKNOWN" || r.type==="UNSPECIFIED" ||
        r.type.startsWith("GOOGLE_ANALYTICS_4_")!==!!r.googleAnalytics4Settings))return;
      function action(name:string,primary:boolean):Check {
        const matches=rows.filter(r=>r.googleAnalytics4Settings?.eventName===name);
        if(matches.length===1 && (matches[0].primaryForGoal===undefined || !matches[0].countingType || !matches[0].category))return "unknown";
        return once(matches,r=>r.status==="ENABLED" && r.googleAnalytics4Settings?.propertyId===property &&
          r.category===(name==="generate_lead"?"SUBMIT_LEAD_FORM":"CONTACT") &&
          r.primaryForGoal===primary && r.countingType==="ONE_PER_CLICK");
      }
      out.leadAction=action("generate_lead",false);
      // Bind the expected action to its validated Ads customer without exposing IDs in the UI.
      const web=rows.filter(r=>r.type==="WEBPAGE" && r.category==="SUBMIT_LEAD_FORM");
      if (!rows.some(r=>r.type==="WEBPAGE" && (!r.id || !r.category)) &&
          web.every(r=>r.primaryForGoal!==undefined && !!r.countingType)) {
        out.directAction=once(web,r=>r.status==="ENABLED" && r.primaryForGoal===true &&
          r.countingType==="ONE_PER_CLICK" &&
          createHash("sha256").update(customer+"/"+r.id).digest("hex")==="7f896296b373f8b829665d150837c1958e10bbd57a026a9c831c42bbc44fe221");
      }
      out.contactAction=action("contact_click",false);
    })(),
    (async()=>{
      if(!search)return;
      const rows=inventory.parse(await search(
        "SELECT campaign.id, campaign.status FROM campaign WHERE campaign.status IN ('ENABLED','PAUSED','REMOVED')"
      ));
      if(new Set(rows.map(r=>r.campaign.id)).size!==rows.length)return;
      const count=(s:string)=>rows.filter(r=>r.campaign.status===s).length;
      out.campaigns={enabled:count("ENABLED"),paused:count("PAUSED"),removed:count("REMOVED")};
    })(),
    (async()=>{
      if(!search)return;
      const [row]=cost.parse(await search(
        "SELECT customer.id, metrics.cost_micros FROM customer WHERE segments.date BETWEEN '"+month+"' AND '"+today+"'"
      ));
      const n=Number(row.metrics.costMicros);
      if(row.customer.id===customer && Number.isSafeInteger(n))out.mtdThb=n/1e6;
    })(),
  ]);
  return out;
}
