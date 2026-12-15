import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const reportHome="https://detectivepulse.app/marketing-insights/ai";
export const callback=reportHome+"/google";
export const gaScope="https://www.googleapis.com/auth/analytics.readonly";
export const flowCookie="__Host-dp-ga-connect";
export const ttl=600;
export function settings(){
  const id=process.env.DP_GA4_OAUTH_CLIENT_ID;
  const secret=process.env.DP_GA4_OAUTH_CLIENT_SECRET;
  const key=process.env.DP_GA4_OAUTH_SEAL_KEY;
  if(!id || !/^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(id) ||
    !secret || secret.length<16 || !key || !/^[a-f0-9]{64}$/.test(key)) return null;
  return {id,secret,key:Buffer.from(key,"hex")};
}
type Settings=NonNullable<ReturnType<typeof settings>>;
export const ownerHash=(actor:string)=>createHash("sha256").update("dp-ga4/v1/"+actor).digest("hex");
const newValue=()=>randomBytes(32).toString("base64url");

type Use="flow"|"refresh";
export function seal(s:Settings,actor:string,use:Use,value:string){
  const iv=randomBytes(12);
  const box=createCipheriv("aes-256-gcm",s.key,iv);
  box.setAAD(Buffer.from([callback,s.id,ownerHash(actor),use].join("|")));
  const data=Buffer.concat([box.update(value,"utf8"),box.final()]);
  return ["v1",iv.toString("base64url"),box.getAuthTag().toString("base64url"),data.toString("base64url")].join(".");
}
export function unseal(s:Settings,actor:string,use:Use,value:string){
  if(!/^v1\.[\w-]{16}\.[\w-]{22}\.[\w-]{1,19900}$/.test(value))throw Error("Invalid token");
  const [,iv,tag,body]=value.split(".");
  const box=createDecipheriv("aes-256-gcm",s.key,Buffer.from(iv,"base64url"));
  box.setAAD(Buffer.from([callback,s.id,ownerHash(actor),use].join("|")));
  box.setAuthTag(Buffer.from(tag,"base64url"));
  return Buffer.concat([box.update(Buffer.from(body,"base64url")),box.final()]).toString("utf8");
}
export function start(s:Settings,actor:string,now=Date.now()){
  const verifier=newValue(),state=newValue();
  const url=new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search=new URLSearchParams({
    client_id:s.id,redirect_uri:callback,response_type:"code",scope:gaScope,
    state,code_challenge:createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method:"S256",access_type:"offline",include_granted_scopes:"false",
    prompt:"select_account consent"
  }).toString();
  return {url:url.href,cookie:seal(s,actor,"flow",JSON.stringify({verifier,state,now}))};
}
export function verifyReturn(s:Settings,actor:string,cookie:string,params:URLSearchParams,now=Date.now()){
  const flow=JSON.parse(unseal(s,actor,"flow",cookie));
  const state=params.get("state")??"";
  if(params.getAll("state").length!==1 || !/^[\w-]{43}$/.test(state) ||
     !timingSafeEqual(Buffer.from(flow.state),Buffer.from(state)) ||
     now<flow.now || now-flow.now>=ttl*1000)throw Error("Invalid callback");
  if(params.has("error"))return null;
  const code=params.get("code");
  if(!code||params.getAll("code").length!==1||code.length>4096)throw Error("Invalid callback");
  return {grant_type:"authorization_code",code,code_verifier:flow.verifier as string,redirect_uri:callback};
}
const token=z.string().min(10).max(12000);
const result=z.object({access_token:token,refresh_token:token.optional(),scope:z.string().optional(),token_type:z.literal("Bearer")});
export async function redeem(s:Settings,body:Record<string,string>){
  const r=await fetch("https://oauth2.googleapis.com/token",{
    method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(6500),
    headers:{"Content-Type":"application/x-www-form-urlencoded"},
    body:new URLSearchParams({...body,client_id:s.id,client_secret:s.secret})
  });
  if(!r.ok)throw Error("Token unavailable");
  const data=result.parse(await r.json());
  if(data.scope!==gaScope && (body.grant_type!=="refresh_token" || data.scope!==undefined))throw Error("Unexpected scope");
  return data;
}
