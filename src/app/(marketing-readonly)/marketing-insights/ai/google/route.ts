import { NextRequest, NextResponse } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { verifyPin } from "@/app/(dashboard)/settings/security-actions";
import { enabledHere } from "../access";
import { reviewKey, getReviews, pinRequired } from "../reviews";
import { isLocalAction } from "../policy";
import { start, redeem, settings, verifyReturn, ttl, flowCookie, reportHome } from "../ga-access";
import { remember } from "../ga-store";
import { verifyAnalytics } from "../google-summary";

export const dynamic="force-dynamic";
export const fetchCache="force-no-store";
const headers={"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex"};
const closed=()=>new NextResponse(null,{status:404,headers});
const cookie={httpOnly:true,secure:true,sameSite:"lax",path:"/"} as const;
function home(result:"connected"|"cancelled"|"account"|"retry"|"pin"|"storage"){
  const r=NextResponse.redirect(reportHome+"?ga="+result,{status:303,headers});
  r.cookies.set(flowCookie,"",{...cookie,maxAge:0});
  return r;
}
async function owner(){
  if(!await enabledHere()||!reviewKey())return null;
  const u=await getCurrentProfile();
  if(!u?.is_active||u.role!=="admin")return null;
  const report=await getReviews(u.id);
  return report&&!report.paused?u.id:null;
}
export async function POST(req:NextRequest){
  try{
    const h=req.headers;
    if(!isLocalAction(h)||h.get("content-type")?.split(";")[0]!=="application/x-www-form-urlencoded"||
      h.has("content-encoding")||!/^([1-9]\d{0,2})$/.test(h.get("content-length")??""))return closed();
    const actor=await owner(),s=settings();
    if(!actor||!s)return closed();
    const form=new URLSearchParams(await req.text());
    if(form.get("intent")!=="connect")return closed();
    if(await pinRequired(actor)){
      const pin=form.get("pin")??"";
      if(!/^\d{4,6}$/.test(pin)||!("ok" in await verifyPin(pin)))return NextResponse.json({error:"pin"},{status:403,headers});
    }
    const f=start(s,actor);
    const r=NextResponse.json({url:f.url},{headers});
    r.cookies.set(flowCookie,f.cookie,{...cookie,maxAge:ttl});
    return r;
  }catch{return closed();}
}
export async function GET(req:NextRequest){
  try{
    const flow=req.cookies.get(flowCookie)?.value;
    if(!flow)return closed();
    const actor=await owner(),s=settings();
    if(!actor||!s)return closed();
    const code=verifyReturn(s,actor,flow,req.nextUrl.searchParams);
    if(!code)return home("cancelled");
    const t=await redeem(s,code);
    if(!t.refresh_token)return home("retry");
    try{await verifyAnalytics(t.access_token);}catch{return home("account");}
    try{await remember(s,actor,t.refresh_token);}catch{return home("storage");}
    return home("connected");
  }catch{return home("retry");}
}
