import { OwnerAnalytics } from "@/components/marketing/owner-analytics";
import Image from "next/image";
import { Crosshair } from "lucide-react";
import { ContactFab } from "@/components/marketing/contact-fab";
import { AssistantWidget } from "@/components/marketing/assistant-widget";
import { StickyContactBar } from "@/components/marketing/sticky-contact-bar";
import { ExitIntent } from "@/components/marketing/exit-intent";
import { SiteNav, SiteFooterLinks, SiteBrand, SiteFooterBranding, SiteFooterPrivacy, SiteServiceDescriptor, EditorialContactDock } from "@/components/marketing/site-nav";
import { FACTS } from "@/lib/marketing/facts";
import { AttributionCapture } from "@/components/marketing/attribution-capture";
import { MarketingDocumentLanguage } from "@/components/marketing/document-language";
import "./editorial-theme.css";

/**
 * Shared public marketing chrome (header + footer) for detectivepulse.com.
 * Wraps the page in the `.theme-detective` palette (FBI × Sherlock dossier look)
 * and lays down the surveillance backdrop (grid + grain + vignette) behind all
 * content. Used by the (marketing) route-group layout and the homepage.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="theme-detective relative min-h-screen overflow-hidden bg-background font-sans text-foreground">
      <MarketingDocumentLanguage />
      {/* Surveillance backdrop */}
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 print:hidden">
        <div className="dp-grid absolute inset-0" />
        <div className="dp-grain absolute inset-0" />
        <div className="dp-vignette absolute inset-0" />
      </div>

      <div className="relative z-10">
        {/* Status strip */}
        <div className="dp-site-status border-b border-border/50 bg-background/60 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            <SiteServiceDescriptor />
            <span className="hidden sm:inline text-primary/70">Confidential // Detective Pulse</span>
            <span>Est. {FACTS.confirmed.foundingYear}</span>
          </div>
        </div>

        {/* Header */}
        <header className="dp-site-header sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-md print:hidden">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
            <SiteBrand />
            <SiteNav />
          </div>
        </header>

        <OwnerAnalytics />
        <main>{children}</main>

        {/* Footer */}
        <footer className="dp-site-footer border-t border-border/60 bg-background/60 print:hidden">
          <div className="mx-auto max-w-5xl px-4 pb-40 pt-8 lg:pb-8">
            <div className="dp-hairline mb-6" />
            <div className="flex flex-col items-center gap-2 text-center">
              <Image src="/marketing/logo.png" width={402} height={111} sizes="196px" alt="Detective Pulse" className="dp-editorial-brand-image" />
              <span className="dp-legacy-brand flex items-center gap-2 font-serif text-base font-bold">
                <Crosshair className="h-4 w-4 text-primary" />
                Detective<span className="text-primary">Pulse</span>
              </span>
              <SiteFooterBranding year={new Date().getFullYear()} />
              <SiteFooterLinks />
              <div id="dp-analytics-settings" className="w-full print:hidden" />
              <SiteFooterPrivacy />
            </div>
          </div>
        </footer>
      </div>

      <AttributionCapture />
      {/* Floating chrome never prints (e.g. the sample report saved as PDF). */}
      <div className="dp-floating-chrome print:hidden">
        <ContactFab />
        <AssistantWidget />
        <StickyContactBar />
        <ExitIntent />
      </div>
      <EditorialContactDock />
    </div>
  );
}
