import { afterEach, expect, it, vi } from "vitest";
import { dailyTotals,summary } from "./google-summary";
const cfg={number:"123456789",property:"1234567",stream:"12345678",tag:"G-TESTONLY000",customer:"1234567890",ga:true,ads:true};
const raw=JSON.stringify({...cfg,account:"dp-reports@example-project.iam.gserviceaccount.com"});
const now=Date.parse("2027-01-08T00:01:00+07:00");

afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
function fake(change:Record<string,unknown>={}){
  const row=(h:string,e:string)=>({dimensionValues:[h,cfg.stream,"detectivepulse.com",e].map(value=>({value})),metricValues:[{value:"3"}]});
  const body={
    dimensionHeaders:["dateHour","streamId","hostName","eventName"].map(name=>({name})),
    metricHeaders:[{name:"eventCount"}],metadata:{timeZone:"Etc/UTC"},rowCount:3,
    rows:[row("2027010116","generate_lead"),row("2027010117","page_view"),row("2027010717","contact_click")],
    ...change
  };
  const f=vi.fn(async (url:string,opts:RequestInit)=>{
    const data=JSON.parse(String(opts.body||"{}"));
    const customer={id:cfg.customer,currencyCode:"THB",timeZone:"Asia/Bangkok",manager:false,testAccount:false,status:"ENABLED"};
    if(url.includes("sts.googleapis"))return Response.json({access_token:"short"});
    if(url.endsWith(":generateAccessToken"))return Response.json({accessToken:"limited"});
    if(url.endsWith("/dataStreams/"+cfg.stream))return Response.json({name:"properties/"+cfg.property+"/dataStreams/"+cfg.stream,
      type:"WEB_DATA_STREAM",webStreamData:{defaultUri:"https://www.detectivepulse.com",measurementId:change.tag??cfg.tag}});
    if(url.endsWith("/"+cfg.property))return Response.json({name:"properties/"+cfg.property,timeZone:"Etc/UTC"});
    if(url.endsWith(":runReport"))return Response.json(body);
    if(url.endsWith(":search")){
      if(change.deny)return new Response("private",{status:403});
      if(data.query.includes("currency_code"))return Response.json({results:[{customer:{...customer,...change}}]});
      if(change.incomplete)return Response.json({});
      if(change.empty)return Response.json({results:[]});
      return Response.json({results:[{customer,metrics:{costMicros:"1520000",clicks:"0"}}]});
    }
    throw Error("unexpected");
  });
  vi.stubGlobal("fetch",f);
  return f;
}
it("uses one closed Bangkok day, including UTC rollover and integer micros",async()=>{
  vi.stubEnv("DP_GOOGLE_REPORTS_V1",raw);
  const f=fake();
  const result=await dailyTotals("test","owner",now);
  expect(result).toEqual({day:"2027-01-07",views:null,leads:null,contacts:null,impressions:null,clicks:0,costMicros:1520000});
  expect(f.mock.calls.some(([,o])=>String(o.body).includes("BETWEEN '2027-01-07' AND '2027-01-07'"))).toBe(true);
});
it("keeps the hour before the boundary and excludes the next day",async()=>{
  vi.stubEnv("DP_GOOGLE_REPORTS_V1",raw);
  const row=(h:string)=>({dimensionValues:[h,cfg.stream,"detectivepulse.com","page_view"].map(value=>({value})),metricValues:[{value:"5"}]});
  fake({rowCount:4,rows:["2027010616","2027010617","2027010716","2027010717"].map(row)});
  expect((await dailyTotals("test","owner",now)).views).toBe(10);
});
it("distinguishes missing Ads rows from an explicit empty inventory",async()=>{
  fake({incomplete:true});
  const a=await summary(raw,"test",now,null,"review");
  expect("review" in a && a.review.campaigns).toBeNull();
  fake({empty:true});
  const b=await summary(raw,"test",now,null,"review");
  expect("review" in b && b.review.campaigns).toEqual({enabled:0,paused:0,removed:0});
});
