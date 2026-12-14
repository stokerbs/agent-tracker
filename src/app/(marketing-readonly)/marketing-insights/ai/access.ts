import "server-only";
import { createElement } from "react";
import { headers } from "next/headers";
import { getLocale } from "next-intl/server";
import Link from "next/link";
import { decodePlan } from "./plan";

// Never infer the expected project from the application's configured client.
export async function enabledHere() {
  if (process.env.DP_MARKETING_OVERVIEW !== "plan-only-v1" || process.env.VERCEL_ENV !== "production") return false;
  const ref = process.env.DP_MARKETING_PROJECT_REF;
  if (!ref || !/^[a-z0-9]{20}$/.test(ref)) return false;
  const expected = "https://" + ref + ".supabase.co";
  const actual = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (actual !== expected && actual !== expected + "/") return false;
  const h = await headers();
  const host = h.get("host")?.toLowerCase();
  const forwarded = h.get("x-forwarded-host")?.toLowerCase();
  return host === "detectivepulse.app" && (forwarded === undefined || forwarded === host);
}

// Navigation only. The destination still performs its own role, owner and PIN checks.
export async function showReviewShortcut() {
  return !!process.env.DP_MARKETING_REVIEW_PUBLIC_KEY && await enabledHere() &&
    !!decodePlan(process.env.DP_MARKETING_PLAN_V1);
}

// Used only after requireRole on the existing insights page.
export async function OverviewLink() {
  if (!(await enabledHere()) || !decodePlan(process.env.DP_MARKETING_PLAN_V1)) return null;
  const en = (await getLocale()) === "en";
  const reviews = !!process.env.DP_MARKETING_REVIEW_PUBLIC_KEY;
  return createElement(Link, {
    href: "/marketing-insights/ai", prefetch: false,
    className: "block rounded-xl border border-primary/30 bg-card px-4 py-3 text-sm font-medium hover:border-primary",
  }, reviews ? (en ? "AI Marketing · Results and approvals →" : "AI Marketing · ผลงานและศูนย์อนุมัติ →") : en ? "AI Marketing · Team and daily schedule →" : "AI Marketing · ทีมการตลาดและตารางงานวันนี้ →");
}
