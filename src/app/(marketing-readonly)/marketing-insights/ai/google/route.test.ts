import { NextRequest } from "next/server";
import { beforeEach, it, expect, vi } from "vitest";
import { randomBytes } from "node:crypto";
import { callback, flowCookie, gaScope, reportHome } from "../ga-access";
import { POST, GET } from "./route";

const m=vi.hoisted(()=>({here:vi.fn(),actor:vi.fn(),read:vi.fn(),pin:vi.fn(),verify:vi.fn(),remember:vi.fn(),check:vi.fn()}));
vi.mock("../access",()=>({enabledHere:m.here}));
vi.mock("@/lib/auth",()=>({getCurrentProfile:m.actor}));
vi.mock("../reviews",()=>({reviewKey:()=>"enabled",getReviews:m.read,pinRequired:m.pin}));
vi.mock("@/app/(dashboard)/settings/security-actions",()=>({verifyPin:m.verify}));
vi.mock("../ga-store",()=>({remember:m.remember}));
vi.mock("../google-summary",()=>({verifyAnalytics:m.check}));
const mockFetch=vi.fn();
beforeEach(()=>{
  vi.resetAllMocks();
  vi.stubGlobal("fetch",mockFetch);
  vi.stubEnv("DP_GA4_OAUTH_CLIENT_ID","123456-example.apps.googleusercontent.com");
  vi.stubEnv("DP_GA4_OAUTH_CLIENT_SECRET","mock-credentials-only");
  vi.stubEnv("DP_GA4_OAUTH_SEAL_KEY",randomBytes(32).toString("hex"));
  m.here.mockResolvedValue(true);m.actor.mockResolvedValue({id:"owner",role:"admin",is_active:true});
  m.read.mockResolvedValue({paused:false});m.pin.mockResolvedValue(false);
  mockFetch.mockResolvedValue(Response.json({access_token:"mock-access-token",refresh_token:"mock-refresh-token",scope:gaScope,token_type:"Bearer"}));
});
function post(origin=new URL(callback).origin){
  return POST(new NextRequest(callback,{method:"POST",headers:{origin,"content-type":"application/x-www-form-urlencoded","content-length":"14"},body:"intent=connect"}));
}
async function returning(error=false){
  const res=await post();
  const url=new URL((await res.json()).url);
  const c=res.cookies.get(flowCookie)!;
  expect(c).toMatchObject({secure:true,httpOnly:true,sameSite:"lax",path:"/"});
  const q=new URLSearchParams({state:url.searchParams.get("state")!,...(error?{error:"access_denied"}:{code:"example"})});
  return new NextRequest(callback+"?"+q.toString(),{headers:{cookie:flowCookie+"="+c.value}});
}
it("blocks cross-origin, preview, wrong role, paused and unlinked admin",async()=>{
  expect((await post("https://example.org")).status).toBe(404);
  m.here.mockResolvedValueOnce(false);
  expect((await post()).status).toBe(404);
  m.actor.mockResolvedValueOnce({id:"other",role:"staff",is_active:true});
  expect((await post()).status).toBe(404);
  m.read.mockResolvedValueOnce({paused:true}).mockResolvedValueOnce(null);
  expect((await post()).status).toBe(404);
  expect((await post()).status).toBe(404);
  expect(mockFetch).not.toHaveBeenCalled();
});
it("requires existing PIN when configured",async()=>{
  m.pin.mockResolvedValue(true);
  const res=await post();
  expect(res.status).toBe(403);
  expect(res.cookies.has(flowCookie)).toBe(false);
});
it("validates the property before saving and scrubs the redirect",async()=>{
  const res=await GET(await returning());
  expect(res.status).toBe(303);
  expect(res.headers.get("location")).toBe(reportHome+"?ga=connected");
  expect(res.headers.get("referrer-policy")).toBe("no-referrer");
  expect(res.cookies.get(flowCookie)?.value).toBe("");
  expect(m.check).toHaveBeenCalledWith("mock-access-token");
  expect(m.remember).toHaveBeenCalledTimes(1);
  expect(m.check.mock.invocationCallOrder[0]).toBeLessThan(m.remember.mock.invocationCallOrder[0]);
});
it("keeps existing access intact on cancellation, changed owner, and wrong property",async()=>{
  await GET(await returning(true));
  const request=await returning();
  m.actor.mockResolvedValueOnce({id:"other",role:"admin",is_active:true});
  await GET(request);
  expect(mockFetch).not.toHaveBeenCalled();
  m.check.mockRejectedValueOnce(new Error("untrusted error"));
  expect((await GET(await returning())).headers.get("location")).toBe(reportHome+"?ga=account");
  expect(m.remember).not.toHaveBeenCalled();
});
