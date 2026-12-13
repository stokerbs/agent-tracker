import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";
import config from "../../../../../vercel.json";

const path = "/api/cron/studio-autopilot-publish";
const request = (auth?: string) => new NextRequest("https://example.invalid" + path, {
  headers: auth ? { authorization: auth } : {},
});

afterEach(() => vi.unstubAllEnvs());

describe("Retired " + path, () => {
  it("is absent from the production schedule", () => {
    expect(config.crons.some((entry) => entry.path === path)).toBe(false);
  });

  it("rejects missing or incorrect authorization", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await GET(request())).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "unit-test-only");
    expect((await GET(request("Bearer invalid"))).status).toBe(401);
  });

  it("returns Gone even for an authenticated stale trigger", async () => {
    vi.stubEnv("CRON_SECRET", "unit-test-only");
    const result = await GET(request("Bearer unit-test-only"));
    expect(result.status).toBe(410);
    expect(await result.json()).toEqual({ ok: false, error: "retired" });
  });
});
