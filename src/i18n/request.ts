import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import { isPublicMarketingRequest } from "@/lib/marketing/public-request";
import { marketingMessagesForPath } from "@/lib/marketing/public-messages";

const LOCALES = ["en", "th"] as const;
type Locale = (typeof LOCALES)[number];

function isValidLocale(v: string): v is Locale {
  return (LOCALES as readonly string[]).includes(v);
}

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const raw = cookieStore.get("locale")?.value ?? "th";
  const locale: Locale = isValidLocale(raw) ? raw : "th";
  const requestHeaders = await headers();
  const publicMarketing = isPublicMarketingRequest(requestHeaders.get("host"), requestHeaders.get("x-marketing-path"));

  return {
    locale,
    // Marketing components use their own TH/EN/ZH copy. Sending the internal
    // app dictionary adds ~125 KB of unrelated serialized data to every page.
    messages: publicMarketing ? marketingMessagesForPath(requestHeaders.get("x-marketing-path")) : (await import(`../../messages/${locale}.json`)).default,
  };
});
