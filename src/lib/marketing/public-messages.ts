import "server-only";
import { marketingLanguageForPath } from "./document-language";

// The global client error boundary is also used by the marketing site. Keep
// just its three labels available instead of the operational app dictionary.
const COPY = {
  th: { title: "เกิดข้อผิดพลาด", description: "ไม่สามารถโหลดหน้านี้ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง", reset: "ลองใหม่อีกครั้ง" },
  en: { title: "Something went wrong", description: "This page could not be loaded. Please try again.", reset: "Try again" },
  "zh-CN": { title: "页面加载出错", description: "暂时无法加载此页面，请重试。", reset: "重试" },
} as const;

export function marketingMessagesForPath(pathname: string | null) {
  return { errorBoundary: { root: COPY[marketingLanguageForPath(pathname ?? "/")] } };
}
