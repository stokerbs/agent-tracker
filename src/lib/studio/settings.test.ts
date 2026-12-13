import { describe, expect, it, vi } from "vitest";
import { DEFAULT_APPROVAL_RULES, getStudioSettings } from "./settings";

const { maybeSingle, select } = vi.hoisted(() => {
  const maybeSingle = vi.fn();
  const select = vi.fn((_columns: string) => ({ eq: () => ({ maybeSingle }) }));
  return { maybeSingle, select };
});

vi.mock("@/lib/supabase/server", () => ({
  createServiceClient: () => ({ from: () => ({ select }) }),
}));

describe("getStudioSettings", () => {
  it("loads only the supported settings and preserves manual review controls", async () => {
    const rules = { require_privacy_safe: true, allow_override: false };
    maybeSingle.mockResolvedValueOnce({
      data: { approval_rules: rules, default_platforms: ["facebook"], obsolete_setting: true },
      error: null,
    });
    const row = await getStudioSettings();
    expect(select).toHaveBeenCalledWith(expect.stringContaining("approval_rules"));
    expect(select).not.toHaveBeenCalledWith("*");
    expect(row).not.toHaveProperty("obsolete_setting");
    expect(row.approval_rules).toEqual(rules);
    expect(row.default_platforms).toEqual(["facebook"]);
  });

  it("retains safe review defaults for malformed settings", async () => {
    maybeSingle.mockResolvedValueOnce({
      data: { approval_rules: { require_privacy_safe: "false" } },
      error: null,
    });
    expect((await getStudioSettings()).approval_rules).toEqual(DEFAULT_APPROVAL_RULES);
  });
});
