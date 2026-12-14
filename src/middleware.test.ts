import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config, middleware } from "./middleware";

function request(path: string, host = "detectivepulse.com", extra: Record<string, string> = {}) {
  return new NextRequest(`https://${host}${path}`, { headers: { host, ...extra } });
}

describe("registered .com language middleware", () => {
  it.each([
    ["/", "th"], ["/articles", "th"], ["/en", "en"],
    ["/en/articles/a-guide", "en"], ["/zh", "zh-CN"], ["/zh/contact", "zh-CN"],
    ["/lp/en/infidelity", "en"],
  ])("forwards %s as %s without an authentication redirect", (path, lang) => {
    const res = middleware(request(path));
    expect(res.headers.get("x-middleware-request-x-marketing-lang")).toBe(lang);
    expect(res.headers.get("x-middleware-override-headers")).toContain("x-marketing-lang");
    expect(res.headers.get("location")).toBeNull();
    expect(res.cookies.getAll()).toEqual([]);
  });

  it("overwrites spoofed headers and ignores the app language cookie", () => {
    const res = middleware(request("/zh/contact", "detectivepulse.com", {
      "x-marketing-lang": "en", cookie: "locale=en", "x-retained-header": "retained",
    }));
    expect(res.headers.get("x-middleware-request-x-marketing-lang")).toBe("zh-CN");
    expect(res.headers.get("x-middleware-request-x-retained-header")).toBe("retained");
    expect(res.headers.get("x-marketing-lang")).toBeNull();
  });

  it.each(["detectivepulse.app", "preview.vercel.app", "detectivepulse.com.evil.test"])(
    "does not modify requests on %s", (host) => {
      const res = middleware(request("/en", host));
      expect(res.headers.get("x-middleware-override-headers")).toBeNull();
    },
  );

  it.each(["/", "/en", "/zh/contact", "/lp/en/infidelity"])(
    "Next's matcher runs for the .com page %s", (path) => {
      for (const host of ["detectivepulse.com", "www.detectivepulse.com"]) {
        expect(unstable_doesMiddlewareMatch({ config, url: `https://${host}${path}`, headers: { host } })).toBe(true);
      }
    },
  );

  it.each(["/api/marketing/lead", "/api/cron/publish-article", "/_next/static/main.js", "/_next/image", "/marketing/logo.png"])(
    "Next's matcher skips %s", (path) => {
      expect(unstable_doesMiddlewareMatch({ config, url: `https://detectivepulse.com${path}`, headers: { host: "detectivepulse.com" } })).toBe(false);
    },
  );

  it.each(["detectivepulse.app", "preview.vercel.app", "detectivepulse.com.evil.test"])(
    "Next's matcher skips host %s", (host) => {
      expect(unstable_doesMiddlewareMatch({ config, url: `https://${host}/zh`, headers: { host } })).toBe(false);
    },
  );
});


describe("scoped www canonical redirects", () => {
  it("uses the exact public Host behind a local or hosting reverse proxy", () => {
    const req = new NextRequest("http://127.0.0.1:3000/en?utm_source=local&gclid=mock-local", {
      headers: { host: "www.detectivepulse.com" },
    });
    const res = middleware(req);
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://detectivepulse.com/en?utm_source=local&gclid=mock-local");
    for (const path of ["/api/marketing/lead", "/cases/private-id", "/auth/callback", "/unknown-app"]) {
      const privateReq = new NextRequest(`http://127.0.0.1:3000${path}`, { headers: { host: "www.detectivepulse.com" } });
      expect(middleware(privateReq).headers.get("location")).toBeNull();
    }
  });

  it.each(["GET", "HEAD"])("redirects %s marketing reads while retaining encoded paths and attribution query", (method) => {
    const path = `${encodeURI("/ติดต่อนักสืบ")}?utm_source=partner%20referral&gclid=example_identifier_123456789&keep=a%2Bb&keep=second`;
    const res = middleware(new NextRequest(`https://www.detectivepulse.com${path}`, { method, headers: { host: "www.detectivepulse.com" } }));
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe(`https://detectivepulse.com${path}`);
    expect(res.cookies.getAll()).toEqual([]);
  });

  it.each(["/", "/en/contact", "/zh/contact", "/articles/published-guide", "/en/articles/legacy-guide", "/zh/articles/指南", "/lp/en/infidelity"])("redirects only the public page %s to the fixed canonical origin", (path) => {
    const res = middleware(request(path, "www.detectivepulse.com"));
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe(new URL(path, "https://detectivepulse.com").href);
  });

  it.each(["/api/marketing/lead", "/api/cron/publish-article", "/auth/callback", "/login", "/cases/private-id", "/portal", "/review/private-token", "/dashboard", "/support", "/unknown-app", "/enough", "/zh-other", "/_next/image", "/marketing/logo.png"])("leaves operational, API, asset or unknown path %s untouched", (path) => {
    const res = middleware(request(path, "www.detectivepulse.com"));
    expect(res.headers.get("location")).toBeNull();
  });

  it.each(["POST", "PUT", "PATCH", "DELETE", "OPTIONS"])("does not redirect %s requests, preserving trusted presentation forwarding", (method) => {
    const res = middleware(new NextRequest("https://www.detectivepulse.com/zh/contact", { method, headers: { host: "www.detectivepulse.com", "x-marketing-lang": "en", "x-marketing-path": "/cases/private-id" } }));
    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("x-middleware-request-x-marketing-lang")).toBe("zh-CN");
    expect(res.headers.get("x-middleware-request-x-marketing-path")).toBe("/zh/contact");
  });

  it.each(["detectivepulse.com", "detectivepulse.app", "preview.vercel.app", "www.detectivepulse.com.evil.test", "notwww.detectivepulse.com"])("never redirects unrelated host %s", (host) => {
    expect(middleware(request("/en/contact", host)).headers.get("location")).toBeNull();
  });
});
