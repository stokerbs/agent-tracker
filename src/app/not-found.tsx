import Link from "next/link";
import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { isPublicMarketingRequest } from "@/lib/marketing/public-request";
import { marketingLanguageForPath } from "@/lib/marketing/document-language";

const MARKETING_COPY = {
  th: { title: "ไม่พบหน้าที่ต้องการ", description: "หน้านี้อาจถูกย้ายหรือไม่มีอยู่ กรุณากลับสู่หน้าแรกเพื่อเลือกบริการที่ต้องการ", back: "กลับสู่หน้าแรก", home: "/" },
  en: { title: "Page not found", description: "This page may have moved or may no longer be available. Return to our homepage to find the service you need.", back: "Return to homepage", home: "/en" },
  "zh-CN": { title: "未找到页面", description: "该页面可能已移动或不再可用。请返回首页，查看您需要的服务。", back: "返回首页", home: "/zh" },
} as const;

export default async function NotFound() {
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-marketing-path");
  // Next can render the not-found boundary as part of a valid page's RSC
  // response. Public marketing requests intentionally have no app dictionary.
  if (isPublicMarketingRequest(requestHeaders.get("host"), pathname)) {
    const copy = MARKETING_COPY[marketingLanguageForPath(pathname ?? "/")];
    return (
      <div className="theme-detective flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-5 text-center text-foreground">
        <p className="text-6xl font-bold text-primary">404</p>
        <h1 className="text-2xl font-semibold">{copy.title}</h1>
        <p className="max-w-sm text-muted-foreground">{copy.description}</p>
        <Button asChild><Link href={copy.home}>{copy.back}</Link></Button>
      </div>
    );
  }

  const t = await getTranslations("notFound");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <p className="text-6xl font-bold text-primary">404</p>
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="max-w-sm text-muted-foreground">{t("description")}</p>
      <Button asChild>
        <Link href="/dashboard">{t("backToDashboard")}</Link>
      </Button>
    </div>
  );
}
