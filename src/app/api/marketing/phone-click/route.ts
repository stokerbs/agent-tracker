import { z } from "zod";
import { isMarketingHost } from "@/lib/marketing/host";
import { createServiceClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { cleanCampaignValue, validClickId } from "@/lib/marketing/attribution";

const field = (max: number) => z.string().max(max).transform(v => cleanCampaignValue(v, max) || null);
const schema = z.object({
  event_id: z.string().uuid(), locale: z.enum(["th", "en", "zh-CN"]),
  measurement: z.literal("ads"),
  utm_source: field(100), utm_medium: field(100), utm_campaign: field(150),
  utm_term: field(150), utm_content: field(150),
  gclid: z.string().max(200).transform(v => validClickId(v) || null),
}).strict();

export async function POST(request: Request) {
  const url = new URL(request.url);
  const h = request.headers;
  const reply = (status: number) => new Response(null, {status});
  if (!isMarketingHost(url.host) || url.protocol !== "https:" || h.get("origin") !== url.origin ||
      h.get("sec-fetch-site") !== "same-origin") return reply(403);
  if (h.get("content-type") !== "application/json" || !h.get("content-length") ||
      Number(h.get("content-length")) > 4096) return reply(400);
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
  if (!(await checkRateLimit("phone_click", ip)).allowed) return reply(429);
  const result = schema.safeParse(await request.json().catch(() => null));
  if (!result.success) return reply(400);
  const { event_id, locale, utm_source, utm_medium, utm_campaign, utm_term, utm_content, gclid } = result.data;
  const {error} = await createServiceClient().from("marketing_phone_clicks").insert({
    event_id, locale, utm_source, utm_medium, utm_campaign, utm_term, utm_content, gclid,
  });
  return reply(!error || error.code === "23505" ? 204 : 503);
}
