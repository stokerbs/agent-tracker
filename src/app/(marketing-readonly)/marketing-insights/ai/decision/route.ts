import { getCurrentProfile } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { verifyPin } from "@/app/(dashboard)/settings/security-actions";
import { enabledHere } from "../access";
import { getReviews, pinRequired, reviewKey } from "../reviews";
import { decision, isLocalAction, receipt, response, validBody } from "../policy";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function POST(request:Request) {
  try {
    if (!(await enabledHere()) || !reviewKey()) return response(404);
    if (!isLocalAction(request.headers)) return response(403);
    if (!validBody(request.headers,1024)) return response(400);
    const profile = await getCurrentProfile();
    if (!profile || profile.role!=="admin" || !profile.is_active) return response(403);
    const input = decision.safeParse(await request.json().catch(()=>null));
    if (!input.success) return response(400);
    const {id,revision,decision:choice,pin} = input.data;
    const current = await getReviews(profile.id);
    if (!current) return response(403);
    if (current.paused || !current.drafts.some(d=>d.id===id && d.revision===revision && d.status==="pending")) return response(409);
    const needsPin = await pinRequired(profile.id);
    if (needsPin && (!pin || !("ok" in await verifyPin(pin)))) return response(403);
    const {data,error} = await createServiceClient().rpc("dp_marketing_decide",{
      p_actor:profile.id,p_id:id,p_revision:revision,p_decision:choice,p_pin_checked:needsPin,
    });
    if (error) return response(503);
    if (data===null) return response(409);
    const result = receipt.parse(data);
    return result.status===choice ? response(200,result) : response(503);
  } catch { return response(503); }
}
