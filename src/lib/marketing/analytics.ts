"use client";

import { sendGTMEvent } from "@next/third-parties/google";
import type { ContactChannel } from "@/lib/marketing/contact-channel";
import { hasAnalyticsConsent } from "./measurement-consent";
import { safeLandingPath } from "./attribution";

/**
 * Typed marketing analytics events (docs/china-market/12 + docs/seo-growth-audit §12.7).
 * Everything goes through GTM's dataLayer (already deferred-loaded on the
 * marketing host); GA4 / conversion tags are configured inside the GTM
 * container. Only opted-in interactions queue before GTM initializes; events
 * from before consent or after withdrawal are discarded.
 *
 * Never send personal data (names, WeChat IDs, emails, free text) or references
 * that link analytics events back to an individual inquiry.
 *
 * `contact_click` is a secondary interaction, never a qualified or paid lead.
 * `generate_lead` is sent by the isolated owner measurement only after a
 * server-acknowledged inquiry. Agency conversion configuration stays unchanged.
 */
export type ContactPlacement =
  | "hero" | "sticky" | "fab" | "exit" | "inline" | "contact_section" | "assistant" | "lp" | "footer" | "nav" | "form_success";

export type MarketingEvent =
  | { event: "career_application"; position?: "field" | "cyber" | "analysis" | "coordination" | "other"; locale: string }
  | { event: "zh_page_view"; page: string; service: string; kind: string }
  | { event: "wechat_cta_click"; placement: WeChatPlacement; page: string; service: string }
  | { event: "wechat_id_copied"; page: string }
  | { event: "contact_click"; channel: ContactChannel; page: string; placement?: ContactPlacement; lang?: string }
  | { event: "lead_submitted"; case_type?: string; locale: string; page?: string }
  | { event: "assistant_opened"; page: string; lang: string }
  | { event: "assistant_lead_created"; page: string; lang: string }
  | { event: "zh_intake_start"; page: string; service: string }
  | { event: "zh_intake_submitted"; service: string; country: string; budget_range: string; urgency: string; page: string }
  | { event: "zh_intake_error"; reason: string; page: string }
  | { event: "partner_intake_start"; page: string }
  | { event: "partner_intake_submitted"; partner_type: string; country: string; services_count: number; page: string }
  | { event: "partner_intake_error"; reason: string; page: string };

export type WeChatPlacement = "header" | "hero" | "service" | "case_study" | "contact" | "sticky" | "footer" | "intake_success";

const SERVICES = ["relationship", "asset", "background", "find_person", "cyber", "mystery_shopper", "corporate", "due_diligence", "partner_verification", "fraud", "legal", "on_site", "other", "general"];
const LANGUAGES = ["th", "en", "zh", "zh-CN"];
const PLACEMENTS = ["hero", "sticky", "fab", "exit", "inline", "contact_section", "assistant", "lp", "footer", "nav", "form_success", "header", "service", "case_study", "contact", "intake_success"];
const EVENT_NAMES = ["career_application","zh_page_view", "wechat_cta_click", "wechat_id_copied", "contact_click", "lead_submitted", "assistant_opened", "assistant_lead_created", "zh_intake_start", "zh_intake_submitted", "zh_intake_error", "partner_intake_start", "partner_intake_submitted", "partner_intake_error"];

/** Build a new payload from finite values, never spreading a caller's object. */
export function analyticsPayload(e: MarketingEvent): Record<string, string | number> | null {
  if (!EVENT_NAMES.includes(e.event)) return null;
  const result: Record<string, string | number> = { event: e.event };
  const input = e as unknown as Record<string, unknown>;
  if (typeof input.page === "string") result.page = safeLandingPath(input.page);
  const finite = (key: string, values: readonly string[]) => {
    const value = input[key];
    if (typeof value === "string" && values.includes(value)) result[key] = value;
  };
  switch (e.event) {
    case "career_application":
      finite("position", ["field", "cyber", "analysis", "coordination", "other"]); finite("locale", LANGUAGES); break;
    case "contact_click":
      finite("channel", ["line", "whatsapp", "phone", "email", "facebook", "wechat"]);
      finite("placement", PLACEMENTS); finite("lang", LANGUAGES); break;
    case "lead_submitted":
      finite("case_type", SERVICES); finite("locale", LANGUAGES); break;
    case "zh_page_view":
      finite("kind", ["service", "info", "location", "home", "article"]);
      finite("service", SERVICES); break;
    case "wechat_cta_click":
      finite("placement", PLACEMENTS); finite("service", SERVICES); break;
    case "zh_intake_start": case "zh_intake_submitted":
      finite("service", SERVICES); break;
    case "assistant_opened": case "assistant_lead_created":
      finite("lang", LANGUAGES); break;
    case "zh_intake_error": case "partner_intake_error":
      finite("reason", ["rate_limited", "invalid_input", "file_rejected", "server_error", "network", "invalid_body"]); break;
    case "partner_intake_submitted":
      finite("partner_type", ["law_firm", "chinese_company", "consultant", "accounting", "advisory", "relocation", "investment", "risk", "lawyer", "other"]);
      if (typeof input.services_count === "number" && Number.isInteger(input.services_count) && input.services_count >= 0 && input.services_count <= 7) result.services_count = input.services_count;
      break;
  }
  return result;
}

export function track(e: MarketingEvent): void {
  if (!hasAnalyticsConsent()) return;
  const payload = analyticsPayload(e);
  if (!payload) return;
  try {
    sendGTMEvent(payload);
  } catch {
    // Analytics must never break the page.
  }
}

/** Current page path for event payloads (SSR-safe). */
export function currentPage(): string {
  if (typeof window === "undefined") return "";
  return safeLandingPath(window.location.pathname);
}

/** Marketing language from a pathname (/en/*, /zh/*, else th) — for event payloads. */
export function langForPath(pathname: string): "th" | "en" | "zh" {
  if (pathname === "/en" || pathname.startsWith("/en/")) return "en";
  if (pathname === "/zh" || pathname.startsWith("/zh/")) return "zh";
  return "th";
}
