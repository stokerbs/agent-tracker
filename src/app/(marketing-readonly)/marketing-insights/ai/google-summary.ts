import "server-only";
import { preflight, type PreflightResult } from "./preflight";
import { z } from "zod";

const config = z.object({
  number:z.string().regex(/^\d{6,16}$/), property:z.string().regex(/^\d{6,15}$/),
  stream:z.string().regex(/^\d{6,16}$/), tag:z.string().regex(/^G-[A-Z0-9]{8,15}$/),
  customer:z.string().regex(/^\d{10}$/),
  account:z.string().regex(/^dp-reports@[a-z][a-z0-9-]{4,28}[a-z0-9]\.iam\.gserviceaccount\.com$/),
  ga:z.boolean(), ads:z.boolean()
}).strict();
type Config = z.infer<typeof config>;
type Issue = "setup"|"identity"|"denied"|"quota"|"mismatch"|"partial"|"empty"|"unavailable";
type Result = {state:Issue} | {state:"ok", values:(number|null)[]};
const unavailable=(state:Issue):Result=>({state});
class Problem extends Error {
  constructor(public issue:Issue) {super("Report unavailable");}
}
function check(valid:unknown, issue:Issue="mismatch"): asserts valid {
  if(!valid) throw new Problem(issue);
}
const day=(n:number)=>new Date(n).toISOString().slice(0,10);
function period(now:number){
  const local=now+7*3600000;
  const start=[day(local-6*86400000),"2026-12-14"].sort()[1];
  const end=day(local);
  return {start,end,since:Date.parse(start+"T00:00:00+07:00"),now};
}
type Window = ReturnType<typeof period> & {closed?:boolean};
type Readers = Pick<Parameters<typeof preflight>[0],"gaGet"|"search">;
function yesterday(now:number):Window{
  const label=day(now+7*3600000-86400000);
  const since=Date.parse(label+"T00:00:00+07:00");
  return {start:label,end:label,since,now:since+86400000-1,closed:true};
}
const bearer=z.string().min(1).max(16384);
async function request(url:string, signal:AbortSignal, token?:string, body?:unknown) {
  const response=await fetch(url,{
    method:body?"POST":"GET", cache:"no-store",redirect:"error",signal,
    headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},
    body:body?JSON.stringify(body):undefined
  });
  if(!response.ok)throw new Problem(response.status===429?"quota":
    [401,403].includes(response.status)?"denied":"unavailable");
  return response.json() as Promise<unknown>;
}
async function exchange(c:Config,jwt:string,signal:AbortSignal){
  const type="urn:ietf:params:oauth:token-type:";
  const result=await request("https://sts.googleapis.com/v1/token",signal,undefined,{
    audience:"//iam.googleapis.com/projects/"+c.number+"/locations/global/workloadIdentityPools/dp-reports/providers/vercel",
    grantType:"urn:ietf:params:oauth:grant-type:token-exchange", requestedTokenType:type+"access_token",
    subjectTokenType:type+"jwt",subjectToken:jwt,scope:"https://www.googleapis.com/auth/cloud-platform"
  });
  return z.object({access_token:bearer}).parse(result).access_token;
}
async function scopedToken(sa:string,access:string,scope:"analytics.readonly"|"adwords",signal:AbortSignal){
  const url="https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/"+sa+":generateAccessToken";
  const result=await request(url,signal,access,{scope:["https://www.googleapis.com/auth/"+scope],lifetime:"600s"});
  return z.object({accessToken:bearer}).parse(result).accessToken;
}

const names=["page_view","generate_lead","contact_click"];
const hosts=["detectivepulse.com","www.detectivepulse.com"];
const integer=z.string().regex(/^\d+$/).transform(Number).refine(Number.isSafeInteger);
const report=z.object({
  dimensionHeaders:z.array(z.object({name:z.string()})),
  metricHeaders:z.array(z.object({name:z.string()})),
  metadata:z.object({timeZone:z.string(),dataLossFromOtherRow:z.boolean().optional(),
    subjectToThresholding:z.boolean().optional(),samplingMetadatas:z.array(z.unknown()).optional()}),
  rowCount:z.number().int().nonnegative().optional(),
  rows:z.array(z.object({dimensionValues:z.array(z.object({value:z.string()})).length(4),
    metricValues:z.array(z.object({value:integer})).length(1)})).optional()
});
async function checkProperty(c:Config,token:string,signal:AbortSignal){
  const prop="properties/"+c.property;
  const stream=prop+"/dataStreams/"+c.stream;
  const admin="https://analyticsadmin.googleapis.com/v1beta/";
  const [a,b]=await Promise.all([request(admin+prop,signal,token),request(admin+stream,signal,token)]);
  const p=z.object({name:z.string(),timeZone:z.string()}).parse(a);
  const s=z.object({name:z.string(),type:z.string(),webStreamData:z.object({
    defaultUri:z.string(),measurementId:z.string()})}).parse(b);
  check(p.name===prop && p.timeZone==="Etc/UTC" && s.name===stream && s.type==="WEB_DATA_STREAM"
    && s.webStreamData.measurementId===c.tag && hosts.includes(new URL(s.webStreamData.defaultUri).host));
  return {prop,p};
}
export async function verifyAnalytics(token:string){
  const c=config.parse(JSON.parse(process.env.DP_GOOGLE_REPORTS_V1??""));
  check(c.ga);
  await checkProperty(c,token,AbortSignal.timeout(6500));
}
async function analytics(c:Config,token:string,w:Window,signal:AbortSignal,readers?:Readers):Promise<Result>{
  const {prop,p}=await checkProperty(c,token,signal);
  if(readers)readers.gaGet=suffix=>request("https://analyticsadmin.googleapis.com/v1beta/"+prop+"/"+suffix,signal,token);
  const fields=["dateHour","streamId","hostName","eventName"];
  const include=(fieldName:string,values:string[])=>({filter:{fieldName,inListFilter:{values,caseSensitive:true}}});
  const r=report.parse(await request("https://analyticsdata.googleapis.com/v1beta/"+prop+":runReport",signal,token,{
    dimensions:fields.map(name=>({name})), metrics:[{name:"eventCount"}],
    dateRanges:[{startDate:day(w.since),endDate:day(w.now)}],
    dimensionFilter:{andGroup:{expressions:[include("streamId",[c.stream]),include("hostName",hosts),include("eventName",names)]}},
    limit:"2000"
  }));
  check(r.metadata.timeZone===p.timeZone && r.dimensionHeaders.map(x=>x.name).join()===fields.join()
    && r.metricHeaders.map(x=>x.name).join()==="eventCount");
  check(!r.metadata.dataLossFromOtherRow && !r.metadata.subjectToThresholding && !r.metadata.samplingMetadatas?.length
    && (r.rowCount??0)===(r.rows?.length??0),"partial");
  const seen=new Set<string>();
  const values:(number|null)[]=[null,null,null];
  for(const row of r.rows??[]){
    const [hour,id,host,event]=row.dimensionValues.map(v=>v.value);
    const key=[hour,id,host,event].join("|");
    check(!seen.has(key) && /^\d{10}$/.test(hour) && id===c.stream && hosts.includes(host) && names.includes(event));
    seen.add(key);
    const at=Date.UTC(+hour.slice(0,4),+hour.slice(4,6)-1,+hour.slice(6,8),+hour.slice(8));
    check((at<=w.now || (w.closed && day(at)===day(w.now))) && new Date(at).toISOString().replace(/\D/g,"").startsWith(hour));
    if(at<w.since || at>w.now)continue;
    const i=names.indexOf(event);
    values[i]=(values[i]??0)+row.metricValues[0].value;
    check(Number.isSafeInteger(values[i]));
  }
  return values.some(v=>v!==null)?{state:"ok",values}:unavailable("empty");
}

async function ads(c:Config,token:string,w:Window,signal:AbortSignal,readers?:Readers):Promise<Result>{
  const url="https://googleads.googleapis.com/v26/customers/"+c.customer+"/googleAds:search";
  const search=async(query:string,strict=false)=>{
    const r=z.object({error:z.never().optional(),results:z.array(z.unknown()).optional(),nextPageToken:z.string().optional()})
      .parse(await request(url,signal,token,{query}));
    check((!strict||Array.isArray(r.results))&&!r.nextPageToken,"partial");
    return r.results??[];
  };
  const info=await search("SELECT customer.id, customer.currency_code, customer.time_zone, customer.manager, customer.test_account, customer.status FROM customer");
  check(info.length===1);
  const {customer:a}=z.object({customer:z.object({id:z.string(),currencyCode:z.string(),timeZone:z.string(),
    manager:z.boolean(),testAccount:z.boolean(),status:z.string()})}).parse(info[0]);
  check(a.id===c.customer && a.currencyCode==="THB" && a.timeZone==="Asia/Bangkok" && !a.manager && !a.testAccount && a.status==="ENABLED");
  if(readers)readers.search=async query=>{
    check(/^SELECT /.test(query) && !query.includes(";"));
    return search(query,true);
  };
  const rows=await search("SELECT customer.id, metrics.impressions, metrics.clicks, metrics.cost_micros FROM customer WHERE segments.date BETWEEN '"+w.start+"' AND '"+w.end+"'");
  if(!rows.length)return unavailable("empty");
  check(rows.length===1,"partial");
  const {customer,metrics:m}=z.object({customer:z.object({id:z.string()}),metrics:z.object({
    impressions:integer.optional(),clicks:integer.optional(),costMicros:integer.optional()
  }).optional()}).parse(rows[0]);
  check(customer.id===c.customer);
  const values=[m?.impressions??null,m?.clicks??null,m?.costMicros===undefined?null:w.closed?m.costMicros:m.costMicros/1e6];
  return values.some(v=>v!==null)?{state:"ok",values}:unavailable("empty");
}

export async function summary(raw:string|undefined,jwt:string|undefined,now=Date.now(),ownerGA?:string|null,
  mode:"view"|"review"|"daily"="view"){
  const w=mode==="daily"?yesterday(now):period(now);
  const readers:Readers|undefined=mode==="review"?{}:undefined;
  const both=(state:Issue)=>({start:w.start,end:w.end,ga:unavailable(state),ads:unavailable(state)});
  let c:Config;
  try{c=config.parse(JSON.parse(raw??""));}catch{return both("setup");}
  if((!c.ga&&!c.ads)||w.now<w.since)return both("setup");
  const signal=AbortSignal.timeout(10000);
  // Ads uses its existing read-only identity. A connected owner only authorizes GA4.
  const viaService=c.ads || (c.ga && ownerGA===undefined);
  const service=viaService && jwt ? exchange(c,jwt,signal).catch(()=>null) : null;
  async function read(enabled:boolean,scope:"analytics.readonly"|"adwords",load:typeof analytics){
    if(!enabled)return unavailable("setup");
    try{
      if(scope==="analytics.readonly" && ownerGA!==undefined){
        return ownerGA ? await load(c,ownerGA,w,signal,readers) : unavailable("setup");
      }
      const access=await service;
      if(!access)return unavailable("identity");
      const token=await scopedToken(c.account,access,scope,signal);
      return await load(c,token,w,signal,readers);
    }catch(e){return unavailable(e instanceof Problem?e.issue:"unavailable");}
  }
  const [ga,ad]=await Promise.all([read(c.ga,"analytics.readonly",analytics),read(c.ads,"adwords",ads)]);
  const result={start:w.start,end:w.end,ga,ads:ad};
  if(!readers)return result;
  const review:PreflightResult=await preflight({property:c.property,customer:c.customer,today:w.end,...readers});
  return {...result,review};
}

export async function dailyTotals(jwt:string|undefined,token:string|null,now=Date.now()){
  const r=await summary(process.env.DP_GOOGLE_REPORTS_V1,jwt,now,token,"daily");
  const [views,leads,contacts]=r.ga.state==="ok"?r.ga.values:[null,null,null];
  const [impressions,clicks,costMicros]=r.ads.state==="ok"?r.ads.values:[null,null,null];
  return {day:r.start,views,leads,contacts,impressions,clicks,costMicros};
}
