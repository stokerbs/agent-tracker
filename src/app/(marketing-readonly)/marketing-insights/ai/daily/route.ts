import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { enabledHere } from "../access";
import { ownerToken } from "../ga-store";
import { dailyTotals } from "../google-summary";

export const dynamic="force-dynamic";
export const fetchCache="force-no-store";
const answer=(status=404)=>new NextResponse(null,{status,headers:{
  "Cache-Control":"private, no-store","X-Robots-Tag":"noindex"
}});

// No browser session or caller-supplied identity. One opaque, short-lived DB ticket per slot.
export async function POST(req:NextRequest){
  try{
    const h=req.headers;
    if(h.has("origin")||h.has("cookie")||h.has("content-encoding")||req.nextUrl.search||
      h.get("content-type")?.split(";")[0]!=="application/json"||
      !/^\d{2,3}$/.test(h.get("content-length")??"")||Number(h.get("content-length"))>128||
      !await enabledHere())return answer();
    const body=await req.text();
    const match=/^\{\s*"ticket"\s*:\s*"([0-9a-f]{64})"\s*\}$/.exec(body);
    if(!match||body.length>128)return answer();
    const args={p_ticket:match[1]};
    const svc=createServiceClient();
    const first=await svc.rpc("dp_daily_take",args);
    if(first.error||typeof first.data!=="string"||!/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/.test(first.data))return answer();
    const ga=await ownerToken(first.data);
    const values=await dailyTotals(h.get("x-vercel-oidc-token")||process.env.VERCEL_OIDC_TOKEN,ga.token??null);
    const last=await svc.rpc("dp_daily_finish",{...args,p_values:values});
    return answer(!last.error&&last.data===true?204:404);
  }catch{return answer();}
}
