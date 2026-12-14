import { beforeEach, describe, expect, it, vi } from "vitest";
import thMessages from "../../messages/th.json";
import enMessages from "../../messages/en.json";

const context = vi.hoisted(() => ({ host: "detectivepulse.com", path: "/", locale: "th" }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: context.locale }) }),
  headers: async () => new Headers({ host: context.host, "x-marketing-path": encodeURI(context.path) }),
}));
vi.mock("next-intl/server", () => ({ getRequestConfig: (callback: unknown) => callback }));

import requestConfig from "./request";

const configure = () => requestConfig({ locale: "th", requestLocale: Promise.resolve(undefined) });

describe("request translation isolation", () => {
  beforeEach(() => {
    context.host = "detectivepulse.com";
    context.path = "/";
    context.locale = "th";
  });

  it.each(["/", "/en/contact", "/zh/contact", "/นักสืบชู้สาว", "/articles/a-guide"])(
    "allows only the small global error-boundary namespace on %s", async (path) => {
      context.path = path;
      const messages = (await configure()).messages!;
      expect(Object.keys(messages)).toEqual(["errorBoundary"]);
      expect(Object.keys(messages.errorBoundary as object)).toEqual(["root"]);
      expect(JSON.stringify(messages).length).toBeLessThan(350);
    },
  );

  it.each(["/login", "/dashboard", "/portal", "/unknown-future-app"])(
    "retains the complete cookie-selected dictionary on .com %s", async (path) => {
      context.path = path;
      expect((await configure()).messages).toEqual(thMessages);
      context.locale = "en";
      expect((await configure()).messages).toEqual(enMessages);
    },
  );

  it.each(["detectivepulse.app", "localhost:3000", "preview.vercel.app"])(
    "retains app messages on %s even if a marketing header is supplied", async (host) => {
      context.host = host;
      expect((await configure()).messages).toEqual(thMessages);
    },
  );

  it("defaults an invalid app locale to Thai", async () => {
    context.path = "/login";
    context.locale = "zh";
    expect(await configure()).toEqual({ locale: "th", messages: thMessages });
  });
});
