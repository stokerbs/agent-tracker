import { describe, expect, it, vi } from "vitest";
import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import ErrorBoundary from "@/app/error";
import { marketingMessagesForPath } from "./public-messages";

describe("marketing global error boundary messages", () => {
  it.each([
    ["/", "เกิดข้อผิดพลาด", "ลองใหม่อีกครั้ง"],
    ["/en/contact", "Something went wrong", "Try again"],
    ["/lp/en/infidelity", "Something went wrong", "Try again"],
    ["/zh/contact", "页面加载出错", "重试"],
  ])("renders the existing boundary for %s with no missing messages", (path, title, reset) => {
    const onError = vi.fn();
    const messages = marketingMessagesForPath(path);
    const html = renderToStaticMarkup(createElement(NextIntlClientProvider, {
      locale: "th", messages, timeZone: "Asia/Bangkok", onError,
      children: createElement(ErrorBoundary, { error: new Error("test boundary"), reset: vi.fn() }),
    } as ComponentProps<typeof NextIntlClientProvider>));
    expect(onError).not.toHaveBeenCalled();
    expect(html).toContain(title);
    expect(html).toContain(reset);
    expect(Object.keys(messages.errorBoundary.root)).toEqual(["title", "description", "reset"]);
    expect(Buffer.byteLength(JSON.stringify(messages))).toBeLessThan(500);
  });
});
