import { NextResponse, type NextRequest, after } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { notifyRole, notificationLinks } from "@/lib/notifications";
import { reportError } from "@/lib/errors";
import {
  zhIntakeSchema, intakeFromFormData,
  ZH_INTAKE_MAX_BODY_BYTES,
} from "@/lib/marketing/zh/intake-schema";
import { generateLeadRef } from "@/lib/marketing/zh/lead-ref";
import { channelFor } from "@/lib/marketing/crm";
import { insertLeadResilient } from "@/lib/marketing/lead-insert";

/**
 * Public initial consultation only. Documents require an authorized subsequent
 * intake process; this endpoint cannot store or upload attachments.
 * Existing stored files and authenticated case workflows remain unchanged.
 */
function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/** Rejections are logged with the reason + IP only — never form content. */
function rejected(reason: string, ip: string, status: number) {
  console.warn("[marketing:zh-intake] rejected", { reason, ip });
  return NextResponse.json({ ok: false, error: reason }, { status });
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  const rl = await checkRateLimit("zh_intake", ip);
  if (!rl.allowed) {
    console.warn("[marketing:zh-intake] rejected", { reason: "rate_limited", ip });
    return NextResponse.json(
      { ok: false, error: "rate_limited" },
      { status: 429, headers: { "retry-after": String(Math.ceil(rl.retryAfterMs / 1000)) } },
    );
  }

  // Refuse oversized bodies before buffering the multipart payload.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (!Number.isFinite(declared) || declared > ZH_INTAKE_MAX_BODY_BYTES) {
    return rejected("file_rejected", ip, 413);
  }

  let fd: FormData;
  try {
    fd = await request.formData();
  } catch {
    return rejected("invalid_body", ip, 400);
  }

  // Honeypot first — a bot that filled it must never learn whether the rest
  // of its payload would have validated. Pretend success, store nothing.
  const website = fd.get("website");
  if (typeof website === "string" && website.length > 0) {
    console.warn("[marketing:zh-intake] rejected", { reason: "honeypot", ip });
    return NextResponse.json({ ok: true, leadRef: generateLeadRef() });
  }

  // Reject every nonempty binary part, including unexpected field names,
  // before validation or service-role writes. Initial consultation is text-only.
  if (Array.from(fd.values()).some((value) => value instanceof File && value.size > 0)) {
    return rejected("file_not_allowed_initial", ip, 400);
  }

  const parsed = zhIntakeSchema.safeParse(intakeFromFormData(fd));
  if (!parsed.success) {
    return rejected("invalid_input", ip, 400);
  }
  const { website: _hp, ...data } = parsed.data;

  const svc = createServiceClient();
  const userAgent = request.headers.get("user-agent")?.slice(0, 300) ?? null;
  const nowIso = new Date().toISOString();
  const row = {
    name: data.name,
    phone: null,
    email: data.email ? data.email : null,
    wechat_id: data.wechatId || null,
    country: data.country || null,
    target_location: data.targetLocation || null,
    service: data.service,
    case_type: data.service,
    known_info: data.knownInfo || null,
    objective: data.objective,
    message: data.contactChannel ? `[Preferred contact: ${data.contactChannel}]\n${data.objective}` : data.objective,
    preferred_start: data.preferredStart ? data.preferredStart : null,
    estimated_duration: data.estimatedDuration || null,
    urgency: data.urgency || null,
    budget_range: data.budgetRange || null,
    landing_page: data.landingPage || null,
    referrer: data.referrer || null,
    utm_source: data.utmSource || null,
    utm_medium: data.utmMedium || null,
    utm_campaign: data.utmCampaign || null,
    utm_term: data.utmTerm || null,
    channel: channelFor({ utm_source: data.utmSource, utm_medium: data.utmMedium, referrer: data.referrer, landing_page: data.landingPage }),
    locale: "zh",
    source: "zh_intake",
    stage: "new",
    stage_changed_at: nowIso,
    user_agent: userAgent,
    consent_at: nowIso,
  };

  // Insert with a fresh lead_ref; on the (astronomically rare) unique
  // collision, try again with a new one.
  let leadId: string | null = null;
  let leadRef = "";
  for (let attempt = 0; attempt < 3 && !leadId; attempt++) {
    leadRef = generateLeadRef();
    const { data: inserted, error } = await insertLeadResilient(
      { ...row, lead_ref: leadRef },
      (r) => svc.from("marketing_leads").insert(r).select("id").single(),
      "marketing:zh-intake",
    );
    if (!error && inserted) {
      leadId = inserted.id;
    } else if (error && error.code !== "23505") {
      reportError(error, "marketing:zh-intake:insert");
      return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
    }
  }
  if (!leadId) {
    reportError(new Error("lead_ref collision after retries"), "marketing:zh-intake:insert");
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }

  console.info("[marketing:zh-intake] lead created", { leadRef, service: data.service, country: data.country || null });

  after(async () => {
    await notifyRole(["admin"], {
      type: "system",
      title: "ลูกค้าจีนใหม่ (Chinese lead)",
      body: `${leadRef} · ${data.service} · ${data.country || "ไม่ระบุประเทศ"} · ${data.targetLocation || "ไม่ระบุพื้นที่"}`,
      url: notificationLinks.leads(),
      priority: "high",
      line: true,
    });
  });

  return NextResponse.json({ ok: true, leadRef, filesUploaded: 0, filesFailed: 0 });
}
