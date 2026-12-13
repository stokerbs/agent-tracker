import { NextResponse, type NextRequest } from "next/server";

// Retired. Stale scheduler invocations must never start a production or publish job.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ ok: false, error: "retired" }, { status: 410 });
}
