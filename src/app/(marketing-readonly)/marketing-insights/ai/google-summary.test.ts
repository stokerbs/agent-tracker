import { afterEach, expect, it, vi } from "vitest";
import { summary } from "./google-summary";
const cfg={number:"123456789",property:"1234567",stream:"12345678",tag:"G-TESTONLY000",customer:"1234567890",ga:true,ads:true};
const raw=JSON.stringify({...cfg,account:"dp-reports@example-project.iam.gserviceaccount.com"});
const now=Date.parse("2027-01-08T00:01:00+07:00");
const run=()=>summary(raw,"test",now);
afterEach(()=>vi.unstubAllGlobals());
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
      return Response.json({results:[{customer,metrics:{costMicros:"1520000",clicks:"0"}}]});
    }
    throw Error("unexpected");
  });
  vi.stubGlobal("fetch",f);
  return f;
}
it("uses the same Bangkok window, excludes UTC spillover, preserves missing metrics",async()=>{
  const f=fake();
  expect(await run()).toEqual({start:"2027-01-02",end:"2027-01-08",ga:{state:"ok",values:[3,null,3]},ads:{state:"ok",values:[null,0,1.52]}});
  for(const [url,options] of f.mock.calls){
    expect(options.cache).toBe("no-store");
    expect(options.redirect).toBe("error");
    if(url.includes("googleads")) {
      expect(url.endsWith("/customers/"+cfg.customer+"/googleAds:search")).toBe(true);
      expect(JSON.parse(String(options.body)).query).toMatch(/^SELECT .* FROM customer/);
    }
    expect(String(options.body)).not.toMatch(/pageLocation|userId|gclid|mutate/i);
  }
});
it("fails closed before making calls",async()=>{
  const f=fake();
  expect((await summary(raw,undefined,now)).ga.state).toBe("identity");
  expect((await summary("{}", "test",now)).ads.state).toBe("setup");
  expect(f).not.toHaveBeenCalled();
});
it("rejects a different tag before reading events",async()=>{
  const f=fake({tag:"G-OTHER"});
  expect((await run()).ga.state).toBe("mismatch");
  expect(f.mock.calls.some(([u])=>u.endsWith(":runReport"))).toBe(false);
});
it.each([{currencyCode:"USD"},{manager:true},{testAccount:true},{id:"0000000000"},{timeZone:"Etc/UTC"}])("rejects unexpected customer %o",async(change)=>{
  fake(change);
  expect((await run()).ads.state).toBe("mismatch");
});
it("keeps GA available when Ads lacks production access",async()=>{
  fake({deny:true});
  expect(await run()).toMatchObject({ga:{state:"ok"},ads:{state:"denied"}});
});
it("does not treat an empty or incomplete response as zero",async()=>{
  fake({rows:[],rowCount:0});
  expect((await run()).ga.state).toBe("empty");
  fake({rowCount:10});
  expect((await run()).ga.state).toBe("partial");
});
it("never requests a disabled source",async()=>{
  const f=fake();
  const r=await summary(JSON.stringify({...JSON.parse(raw),ads:false}),"test",now);
  expect(r.ga.state).toBe("ok");
  expect(f.mock.calls.some(([u,o])=>u.includes("googleads")||String(o.body).includes("adwords"))).toBe(false);
});
