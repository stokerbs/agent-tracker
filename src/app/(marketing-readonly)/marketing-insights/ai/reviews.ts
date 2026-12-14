import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { display } from "./policy";

export function reviewKey() {
  return process.env.DP_MARKETING_REVIEW_PUBLIC_KEY?.trim() || "";
}
export async function getReviews(actor:string) {
  const svc = createServiceClient();
  const {data,error} = await svc.rpc("dp_marketing_read",{p_actor:actor});
  if (error) throw new Error("Review unavailable");
  if (data===null) return null;
  return display.parse(data);
}
export async function pinRequired(actor:string) {
  const {data,error} = await createServiceClient().from("user_pins").select("profile_id").eq("profile_id",actor).maybeSingle();
  if (error) throw new Error("Lock unavailable");
  return !!data;
}
