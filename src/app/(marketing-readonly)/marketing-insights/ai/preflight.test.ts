import { expect, it, vi } from "vitest";
import { preflight } from "./preflight";

const ids={property:"1234567",customer:"1234567890",today:"2027-01-05"};
const prefix="properties/"+ids.property+"/";
const googleAdsLinks=[{name:prefix+"googleAdsLinks/1",customerId:ids.customer,adsPersonalizationEnabled:false}];
const keyEvents=["generate_lead","contact_click"].map((eventName,i)=>({eventName,name:prefix+"keyEvents/"+i}));
const actions=keyEvents.map(({eventName})=>({conversionAction:{
  type:"GOOGLE_ANALYTICS_4_CUSTOM",category:eventName==="generate_lead"?"SUBMIT_LEAD_FORM":"CONTACT",status:"ENABLED",primaryForGoal:false,countingType:"ONE_PER_CLICK",
  googleAnalytics4Settings:{eventName,propertyId:ids.property},
}}));
function readers(rows:unknown[]=actions){
  const gaGet=async(s:string)=>s==="googleAdsLinks"?{googleAdsLinks}:{keyEvents};
  const search=vi.fn(async(q:string)=>{
    if(q.includes("FROM conversion_action"))return rows;
    if(q.includes("FROM campaign"))return [{campaign:{status:"PAUSED",id:"1",name:"do not return"}}];
    return [{customer:{id:ids.customer},metrics:{costMicros:"0"}}];
  });
  return {...ids,gaGet,search};
}
it("returns bounded statuses, separate inventory and genuine zero spend",async()=>{
  const r=readers();
  expect(await preflight(r)).toEqual({link:"ok",leadKey:"ok",contactKey:"ok",leadAction:"ok",directAction:"missing",
    contactAction:"ok",campaigns:{enabled:0,paused:1,removed:0},mtdThb:0});
  expect(r.search.mock.calls.every(([q])=>q.startsWith("SELECT "))).toBe(true);
  expect(r.search.mock.calls.some(([q])=>q.includes("BETWEEN '2027-01-01' AND '2027-01-05'"))).toBe(true);
});
it("does not infer missing entries or zero spend from incomplete responses",async()=>{
  const r=await preflight({...ids,gaGet:async()=>({keyEvents,googleAdsLinks,nextPageToken:"more"}),
    search:async()=>{throw Error("private");}});
  expect(r).toEqual({link:"unknown",leadKey:"unknown",contactKey:"unknown",leadAction:"unknown",directAction:"unknown",
    contactAction:"unknown",campaigns:null,mtdThb:null});
});
it("shows duplicates and wrong property or counting rules as review",async()=>{
  const lead=actions[0].conversionAction;
  for(const row of [
    {...lead,category:"CONTACT"},{...lead,countingType:"MANY_PER_CLICK"},{...lead,primaryForGoal:true},
    {...lead,googleAnalytics4Settings:{...lead.googleAnalytics4Settings,propertyId:"1234568"}},
  ])expect((await preflight(readers([{conversionAction:row}]))).leadAction).toBe("review");
  const r=await preflight(readers([...actions,actions[1]]));
  expect(r.contactAction).toBe("review");
});
it("flags duplicate and mismatched web form actions and incomplete settings",async()=>{
  const row={type:"WEBPAGE",category:"SUBMIT_LEAD_FORM",id:"22222",status:"ENABLED",primaryForGoal:true,countingType:"ONE_PER_CLICK"};
  for(const web of [[row],[row,row],[{...row,primaryForGoal:false}],[{...row,countingType:"MANY_PER_CLICK"}]]){
    const r=await preflight(readers(web.map(conversionAction=>({conversionAction}))));
    expect(r.directAction).toBe("review");
  }
  for(const missing of ["id","category","primaryForGoal","countingType"]){
    const r=await preflight(readers([{conversionAction:{...row,[missing]:undefined}}]));
    expect(r.directAction).toBe("unknown");
  }
});

it("distinguishes a complete empty list from unavailable metrics and readers",async()=>{
  const r=await preflight({...ids,search:async()=>[]});
  expect(r.leadAction).toBe("missing");
  expect(r.link).toBe("unknown");
  expect(r.mtdThb).toBeNull();
  const ctx=readers();
  await preflight({...ctx,today:"2027-02-30"});
  expect(ctx.search).not.toHaveBeenCalled();
});
