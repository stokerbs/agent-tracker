import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Inter, JetBrains_Mono, Playfair_Display } from "next/font/google";
import { Toaster } from "sonner";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { ThemeProvider } from "@/components/theme-provider";
import { SplashGate } from "@/components/layout/splash-gate";
import { PwaRegister } from "@/components/pwa-register";
import { DeferredGTM } from "@/components/marketing/deferred-gtm";
import { isMarketingHost } from "@/lib/marketing/host";
import { documentLanguage } from "@/lib/marketing/document-language";
import { isPublicMarketingRequest } from "@/lib/marketing/public-request";
import "./globals.css";
import "./pulse.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"],
});
// Vintage serif for the public marketing site (the "detective dossier" display
// face). preload:false so the app/dashboard pages don't fetch it — only the
// marketing pages that use the `font-serif` utility pull the glyphs.
const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["500", "600", "700", "800"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL("https://detectivepulse.com"),
  title: {
    default: "Detective Pulse — Operations Command Center",
    template: "%s · Detective Pulse",
  },
  description:
    "Operations management platform for private investigators, surveillance teams and field agents.",
  applicationName: "Detective Pulse",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Detective Pulse",
    url: "https://detectivepulse.com",
    title: "Detective Pulse — Operations Command Center",
    description:
      "Operations management platform for private investigators, surveillance teams and field agents.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Detective Pulse — Operations Command Center",
    description:
      "Operations management platform for private investigators, surveillance teams and field agents.",
  },
};

export async function generateViewport(): Promise<Viewport> {
  const host = (await headers()).get("host");
  const marketing = isMarketingHost(host);
  return {
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: "#ffffff" },
      { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
    ],
    width: "device-width",
    initialScale: 1,
    // The public marketing site (detectivepulse.com) MUST allow pinch-zoom for
    // accessibility (WCAG 1.4.4) and mobile UX. Only the app host locks zoom so
    // it feels like a native app (map pinch-zoom is handled by the Maps API).
    ...(marketing ? {} : { maximumScale: 1, userScalable: false }),
    // Required so iOS safe-area-inset env() values are non-zero in the native shell.
    viewportFit: "cover",
  };
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  // Google Tag Manager — marketing site only (ad conversion tracking for
  // detectivepulse.com), inert unless NEXT_PUBLIC_GTM_ID is configured.
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
  const hdrs = await headers();
  const host = hdrs.get("host");
  const publicMarketing = isPublicMarketingRequest(host, hdrs.get("x-marketing-path"));
  // Request configuration supplies only three global error-boundary labels
  // for public marketing; app routes retain their complete dictionary.
  const messages = await getMessages();
  const showGtm = Boolean(gtmId) && publicMarketing;
  // The .com language follows the URL, independently of the app locale cookie.
  const htmlLang = documentLanguage(host, hdrs.get("x-marketing-lang"), locale);

  return (
    <html lang={htmlLang} suppressHydrationWarning
      data-pulse-app={!isMarketingHost(host) && !publicMarketing ? "" : undefined}>
      <body className={`${inter.variable} ${jetbrainsMono.variable} ${playfair.variable} font-sans antialiased`}>
        {showGtm && <DeferredGTM gtmId={gtmId!} />}
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            {!publicMarketing && <SplashGate />}
            {!publicMarketing && <PwaRegister />}
            {children}
            <Toaster richColors position="top-right" closeButton />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
