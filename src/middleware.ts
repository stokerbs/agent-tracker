import { NextResponse, type NextRequest } from "next/server";
import { isMarketingHost } from "@/lib/marketing/host";
import { shouldRedirectMarketingWww } from "@/lib/marketing/public-paths";
import { marketingLanguageForPath } from "@/lib/marketing/document-language";

// Next.js discovers middleware beside src/app, not at the repository root.
// Only forward presentation metadata for the public .com website. Session
// enforcement remains in the existing layouts, actions, routes and RLS.
export function middleware(request: NextRequest) {
  if (!isMarketingHost(request.headers.get("host"))) return NextResponse.next();

  // Consolidate only public page reads. APIs, authentication, unknown app
  // routes and writes keep their current routing and operational behavior.
  if (shouldRedirectMarketingWww(request.headers.get("host"), request.method, request.nextUrl.pathname)) {
    const canonical = new URL(request.url);
    canonical.protocol = "https:";
    canonical.hostname = "detectivepulse.com";
    canonical.port = "";
    return NextResponse.redirect(canonical, 308);
  }

  const requestHeaders = new Headers(request.headers);
  // Never trust an incoming language header; derive it from the actual URL.
  requestHeaders.set("x-marketing-lang", marketingLanguageForPath(request.nextUrl.pathname));
  // Used only to scope public presentation resources. Overwrite any incoming
  // value so a client cannot disable the app's translation context by spoofing it.
  requestHeaders.set("x-marketing-path", request.nextUrl.pathname);
  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: [
    {
      source: "/((?!api(?:/|$)|_next/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
      has: [{ type: "host", value: "(www\\.)?detectivepulse\\.com" }],
    },
  ],
};
