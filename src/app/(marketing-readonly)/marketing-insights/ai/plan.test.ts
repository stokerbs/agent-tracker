import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { gzipSync } from "node:zlib";
import { renderToStaticMarkup } from "react-dom/server";
import { decodePlan, today } from "./plan";
import { OverviewLink } from "./access";
import Page from "./page";

const mock = vi.hoisted(() => ({role:vi.fn(),pin:vi.fn(),headers:vi.fn(),locale:vi.fn()}));
vi.mock("next/headers", () => ({headers:mock.headers}));
vi.mock("next/navigation", () => ({notFound: () => { throw Error("hidden"); }}));
vi.mock("next-intl/server", () => ({getLocale:mock.locale}));
vi.mock("@/lib/auth", () => ({requireRole:mock.role}));
vi.mock("./reviews", () => ({pinRequired:mock.pin,reviewKey:()=>"",getReviews:vi.fn()}));
vi.mock("@/components/layout/app-lock", () => ({
  AppLockProvider: ({children}: {children: React.ReactNode}) => children,
}));

const sample = {
  team:[["ทีม","Team","ประสานงาน","Coordination"]],
  slots:[{time:"12:34",title:["ตัวอย่าง","Example"],roles:[0]}, {time:"15:29",title:["อื่น","Other"],roles:[0]}],
  week:[[0],[1],[0],[0],[0],[0],[1]], notes:[],
};
const encode = (o: unknown) => gzipSync(JSON.stringify(o)).toString("base64");

beforeEach(() => {
  vi.stubEnv("DP_MARKETING_OVERVIEW","plan-only-v1");
  vi.stubEnv("VERCEL_ENV","production");
  vi.stubEnv("DP_MARKETING_PROJECT_REF","a".repeat(20));
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL","https://"+"a".repeat(20)+".supabase.co");
  vi.stubEnv("DP_MARKETING_PLAN_V1",encode(sample));
  mock.headers.mockResolvedValue(new Headers({host:"detectivepulse.app"}));
  mock.locale.mockResolvedValue("th");
  mock.role.mockResolvedValue({id:"fixture",role:"admin",is_active:true});
  mock.pin.mockResolvedValue(true);
});
afterEach(() => { vi.unstubAllEnvs(); vi.resetAllMocks(); });

it("validates the entire week, keys, bounds, labels and compressed size", () => {
  for (const item of [{...sample,leak:1},{...sample,week:[[0]]},{...sample,team:[]},
    {...sample,slots:[{...sample.slots[0],roles:[2]},sample.slots[1]]},
    {...sample,slots:[{...sample.slots[0],time:"25:61"},sample.slots[1]]},
    {...sample,week:Array(7).fill([0,0])},{...sample,week:Array(7).fill([1,0])},
    {...sample,week:Array(7).fill([2])},{...sample,notes:[["X".repeat(70000),"text"]]}]) {
    expect(decodePlan(encode(item))).toBeNull();
  }
  expect(decodePlan("!")).toBeNull();
  expect(decodePlan("x".repeat(16001))).toBeNull();
});

it("switches days at Bangkok midnight", () => {
  const plan = decodePlan(encode(sample))!;
  const monday = Date.parse("2026-12-14T00:00:00+07:00");
  expect(today(plan,monday-1)).toEqual([sample.slots[1]]);
  expect(today(plan,monday)).toEqual([sample.slots[0]]);
  expect(today(plan,monday+86400000)).toEqual([sample.slots[1]]);
});

it("rejects other hosts and forwarded host mismatches before access", async () => {
  for (const host of ["detectivepulse.com","www.detectivepulse.com","detectivepulse.app.test","preview.vercel.app",""]) {
    mock.headers.mockResolvedValue(new Headers({host}));
    expect(await OverviewLink()).toBeNull();
    await expect(Page()).rejects.toThrow("hidden");
  }
  mock.headers.mockResolvedValue(new Headers({host:"detectivepulse.app","x-forwarded-host":"example.org"}));
  await expect(Page()).rejects.toThrow("hidden");
  expect(mock.role).not.toHaveBeenCalled();
});

it("requires an exact environment, mode and project match", async () => {
  for (const [key,value] of [
    ["DP_MARKETING_PROJECT_REF",""],["DP_MARKETING_PROJECT_REF","b".repeat(20)],
    ["DP_MARKETING_OVERVIEW",""],["DP_MARKETING_OVERVIEW","read-only-v1"],
    ["VERCEL_ENV","preview"],["NEXT_PUBLIC_SUPABASE_URL",""],
    ["NEXT_PUBLIC_SUPABASE_URL",process.env.NEXT_PUBLIC_SUPABASE_URL+".test"],
  ]) {
    const original = process.env[key];
    vi.stubEnv(key,value);
    expect(await OverviewLink()).toBeNull();
    await expect(Page()).rejects.toThrow("hidden");
    vi.stubEnv(key,original);
  }
  expect(mock.role).not.toHaveBeenCalled();
});

it("hides a missing or invalid plan from both routes", async () => {
  for (const value of ["","broken",encode({})]) {
    vi.stubEnv("DP_MARKETING_PLAN_V1",value);
    expect(await OverviewLink()).toBeNull();
    await expect(Page()).rejects.toThrow("hidden");
  }
  expect(mock.pin).not.toHaveBeenCalled();
});

it("requires admin and retains the existing lock", async () => {
  mock.role.mockRejectedValueOnce(Error("denied"));
  await expect(Page()).rejects.toThrow("denied");
  expect(mock.pin).not.toHaveBeenCalled();
  const view = await Page();
  expect(mock.role).toHaveBeenCalledWith(["admin"]);
  expect(mock.pin).toHaveBeenCalledWith("fixture");
  expect(view.props.hasPin).toBe(true);
  expect((await OverviewLink())?.props.prefetch).toBe(false);
});

it("renders read-only markup in both locales without actions or scripts", async () => {
  for (const lang of ["th","en"]) {
    mock.locale.mockResolvedValue(lang);
    const html = renderToStaticMarkup(await Page());
    expect(html).toContain(lang==="th"?"แสดงแผนงานเท่านั้น":"Schedule only");
    expect(html).not.toMatch(/<form|<button|<script|\/api\/|supabase\.co/);
    expect(html.match(/href="/g)).toHaveLength(1);
    expect(html).toContain('href="/marketing-insights"');
  }
});

it("does not show information to disabled administrators or when the PIN lookup fails",async()=>{
  mock.role.mockResolvedValueOnce({id:"fixture",role:"admin",is_active:false});
  await expect(Page()).rejects.toThrow("hidden");
  expect(mock.pin).not.toHaveBeenCalled();
  mock.pin.mockRejectedValueOnce(Error("unavailable"));
  await expect(Page()).rejects.toThrow("hidden");
});
