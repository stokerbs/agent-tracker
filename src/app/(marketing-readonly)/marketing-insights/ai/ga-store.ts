import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { ownerHash, redeem, seal, settings, unseal } from "./ga-access";

const table="dp_ga4_owner_token";
type Settings=NonNullable<ReturnType<typeof settings>>;

export async function remember(s:Settings,actor:string,refresh:string){
  const owner_hash=ownerHash(actor);
  const {error,data}=await createServiceClient().from(table).upsert({
    owner_hash,sealed:seal(s,actor,"refresh",refresh),changed_at:new Date().toISOString()
  },{onConflict:"owner_hash"}).select("owner_hash").single();
  if(error||data?.owner_hash!==owner_hash) throw Error("Storage unavailable");
}

export async function ownerToken(actor:string){
  const s=settings();
  if(!s)return {state:"setup"} as const;
  try{
    const {error,data}=await createServiceClient().from(table)
      .select("sealed").eq("owner_hash",ownerHash(actor)).maybeSingle();
    if(error)return {state:"storage"} as const;
    if(!data)return {state:"start"} as const;
    const refresh=unseal(s,actor,"refresh",data.sealed);
    const tokens=await redeem(s,{grant_type:"refresh_token",refresh_token:refresh});
    if(tokens.refresh_token&&tokens.refresh_token!==refresh)await remember(s,actor,tokens.refresh_token);
    return {state:"connected",token:tokens.access_token} as const;
  }catch{return {state:"retry"} as const;}
}
