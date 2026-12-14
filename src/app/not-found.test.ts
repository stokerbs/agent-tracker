import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const context = vi.hoisted(() => ({ host: "detectivepulse.com", path: "/" }));
const getTranslations = vi.hoisted(() => vi.fn(async () => (key: string) => ({ title: "App page missing", description: "App description", backToDashboard: "Back to dashboard" } as Record<string, string>)[key]));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ host: context.host, "x-marketing-path": encodeURI(context.path) }),
}));
vi.mock("next-intl/server", () => ({ getTranslations }));

import NotFound from "./not-found";

describe("not-found boundary translation isolation", () => {
  beforeEach(() => {
    context.host = "detectivepulse.com";
    context.path = "/";
    getTranslations.mockClear();
  });

  it.each([
    ["/", "ไม่พบหน้าที่ต้องการ", "/"],
    ["/นักสืบชู้สาว", "ไม่พบหน้าที่ต้องการ", "/"],
    ["/en/contact", "Page not found", "/en"],
    ["/lp/en/infidelity", "Page not found", "/en"],
    ["/zh/contact", "未找到页面", "/zh"],
  ])("renders the %s public boundary without reading an app namespace", async (path, title, home) => {
    context.path = path;
    const html = renderToStaticMarkup(await NotFound());
    expect(getTranslations).not.toHaveBeenCalled();
    expect(html).toContain(title);
    expect(html).toContain(`href="${home}"`);
    expect(html).not.toContain("/dashboard");
  });

  it.each([
    ["detectivepulse.com", "/login"],
    ["detectivepulse.com", "/unknown-future-app"],
    ["detectivepulse.app", "/"],
    ["localhost:3000", "/en/contact"],
  ])("preserves the original app boundary on %s%s", async (host, path) => {
    context.host = host;
    context.path = path;
    const html = renderToStaticMarkup(await NotFound());
    expect(getTranslations).toHaveBeenCalledExactlyOnceWith("notFound");
    expect(html).toContain("App page missing");
    expect(html).toContain("App description");
    expect(html).toContain('href="/dashboard"');
    expect(html).toContain("Back to dashboard");
  });
});
