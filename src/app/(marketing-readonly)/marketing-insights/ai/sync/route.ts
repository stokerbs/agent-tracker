import { createServiceClient } from "@/lib/supabase/server";
import { enabledHere } from "../access";
import { reviewKey } from "../reviews";
import { exchange, response, validBody, verifiedInput } from "../policy";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function POST(request:Request) {
  try {
    const key = reviewKey();
    if (!(await enabledHere()) || !key) return response(404);
    if (request.headers.has("cookie") || request.headers.has("origin") ||
        !validBody(request.headers,3000000)) return response(403);
    const signature = request.headers.get("x-dp-signature")||"";
    if (signature.length!==512) return response(403);
    const payload = verifiedInput(Buffer.from(await request.arrayBuffer()),signature,key);
    if (!payload) return response(403);
    const {data,error} = await createServiceClient().rpc("dp_marketing_snapshot",{p_input:payload});
    if (error) return response(503);
    if (data===null) return response(409);
    return response(200,exchange.parse(data));
  } catch { return response(503); }
}
