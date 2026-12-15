import { afterEach,expect,it,vi } from "vitest";
import { createHash,randomBytes } from "node:crypto";
import { gaScope,start,verifyReturn,redeem,seal,unseal,callback } from "./ga-access";
import { summary } from "./google-summary";

const config={id:"example",secret:"mock-client-only",key:randomBytes(32)};
const actor="mock-owner";
afterEach(()=>vi.unstubAllGlobals());
it("requests a single read scope with offline consent, PKCE and no client secret",()=>{
  const a=start(config,actor);
  const b=start(config,actor);
  expect(a.cookie).not.toBe(b.cookie);
  const url=new URL(a.url);
  expect(url.origin).toBe("https://accounts.google.com");
  const q=url.searchParams;
  expect(q.get("scope")).toBe(gaScope);
  expect(q.get("access_type")).toBe("offline");
  expect(q.get("include_granted_scopes")).toBe("false");
  expect(q.get("redirect_uri")).toBe(callback);
  expect(a.url).not.toContain(config.secret);
  q.set("code","example");
  const ret=verifyReturn(config,actor,a.cookie,q)!;
  expect(createHash("sha256").update(ret.code_verifier).digest("base64url")).toBe(q.get("code_challenge"));
  expect(()=>verifyReturn(config,actor,b.cookie,q)).toThrow();
});
it("blocks replay across owners, expiration and duplicated parameters",()=>{
  const f=start(config,actor,0);
  const q=new URL(f.url).searchParams;
  q.set("code","test");
  expect(()=>verifyReturn(config,"other",f.cookie,q,1)).toThrow();
  expect(()=>verifyReturn(config,actor,f.cookie,q,600000)).toThrow();
  q.append("state","second");
  expect(()=>verifyReturn(config,actor,f.cookie,q,1)).toThrow();
});
it("isolates ciphertext by purpose, owner and OAuth client",()=>{
  const token="mock-refresh-value";
  const data=seal(config,actor,"refresh",token);
  expect(data).not.toContain(token);
  expect(unseal(config,actor,"refresh",data)).toBe(token);
  expect(()=>unseal(config,actor,"flow",data)).toThrow();
  expect(()=>unseal(config,"other","refresh",data)).toThrow();
  expect(()=>unseal({...config,id:"other"},actor,"refresh",data)).toThrow();
  expect(()=>unseal(config,actor,"refresh",data+"xx")).toThrow();
});
it("rejects unexpected OAuth privileges, redirects and leaked error bodies",async()=>{
  const f=vi.fn().mockResolvedValueOnce(Response.json({scope:gaScope+" email",token_type:"Bearer",access_token:"mock-token-value"}))
    .mockResolvedValueOnce(new Response("sensitive",{status:401}));
  vi.stubGlobal("fetch",f);
  await expect(redeem(config,{grant_type:"authorization_code"})).rejects.toThrow("Unexpected scope");
  await expect(redeem(config,{grant_type:"refresh_token"})).rejects.toThrow("Token unavailable");
  expect(f.mock.calls[0][0]).toBe("https://oauth2.googleapis.com/token");
  expect(f.mock.calls[0][1]).toMatchObject({cache:"no-store",redirect:"error",method:"POST"});
});
it("separates OAuth analytics access from federated Ads access",async()=>{
  const conf={number:"12345678",stream:"12345678",tag:"G-TESTTEST00",customer:"1234567890",property:"12345678",
    account:"dp-reports@example-project.iam.gserviceaccount.com",ga:true,ads:true};
  const f=vi.fn(async (url:string,opt:RequestInit)=>{
    if(url.includes("analyticsadmin"))return new Response(null,{status:403});
    if(url.includes("sts.googleapis"))return Response.json({access_token:"federated"});
    if(url.endsWith(":generateAccessToken"))return Response.json({accessToken:"ads-only"});
    return new Response(null,{status:403});
  });
  vi.stubGlobal("fetch",f);
  const now=Date.UTC(2027,2,15);
  const r=await summary(JSON.stringify(conf),"example",now,"owner-only");
  expect(r.ga.state).toBe("denied");
  expect(f.mock.calls.filter(([u])=>u.includes("googleads")).length).toBe(1);
  for(const [url,o] of f.mock.calls){
    expect(JSON.stringify(o).includes("owner-only")).toBe(url.includes("analyticsadmin"));
    expect(JSON.stringify(o)).not.toContain("analytics.readonly");
  }
  f.mockClear();
  await summary(JSON.stringify(conf),undefined,now,"owner-only");
  expect(f.mock.calls.length).toBe(2);
  expect(f.mock.calls.every(([u])=>u.includes("analyticsadmin"))).toBe(true);
});
