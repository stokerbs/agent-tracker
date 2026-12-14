import "./editorial-home.css";
import { HomeSectionHeading as SectionHeading, HomeServiceCard, HomeProcess } from "@/components/marketing/editorial-home";
import { CustomerJourneys, ServiceAreas } from "@/components/marketing/customer-journeys";
import Link from "next/link";
import Image from "next/image";
import {
  Search, HeartCrack, Wallet, MapPin, Smartphone, UserSearch, ShieldCheck, ClipboardCheck,
  PhoneCall, ArrowRight, PlayCircle, Crosshair, Fingerprint,
} from "lucide-react";
import { Eyebrow, FileTag, Stamp, CornerTicks } from "@/components/marketing/ui";
import { DetectiveHero } from "@/components/marketing/detective-hero";
import { ArticleCover } from "@/components/marketing/article-cover";
import { Faq } from "@/components/marketing/faq";
import { LeadForm } from "@/components/marketing/lead-form";
import { MarketingJsonLd } from "@/components/marketing/json-ld";
import { LineIcon, WhatsAppIcon, FacebookIcon } from "@/components/marketing/brand-icons";
import { TrackedLink } from "@/components/marketing/tracked-link";
import { getMarketingPageEN } from "@/lib/marketing/content";
import { getServicePage } from "@/lib/marketing/pages";
import { FAQ_EN } from "@/lib/marketing/faq";
import { CONTACT } from "@/lib/marketing/contact";

const YOUTUBE_URL = CONTACT.youtubeUrl;

export const SERVICES: { slug: string; label: string; blurb: string; Icon: typeof Search }[] = [
  { slug: "cheating-spouse-investigator", label: "Cheating Spouse", blurb: "Understand a relationship concern with discreet investigation in Thailand.", Icon: HeartCrack },
  { slug: "asset-investigation", label: "Asset Investigation", blurb: "Trace asset information to help you plan your next step.", Icon: Wallet },
  { slug: "background-check", label: "Background Check", blurb: "Check a person’s background before a relationship, appointment or transaction.", Icon: UserSearch },
  { slug: "find-missing-person", label: "Find a Person", blurb: "Find missing people, reconnect with family or trace someone you have lost contact with.", Icon: MapPin },
  { slug: "cyber-investigation", label: "Cyber Investigation", blurb: "Social media, online fraud, and digital footprint investigations.", Icon: Smartphone },
  { slug: "mystery-shopper", label: "Mystery Shopper", blurb: "Audit your own service quality, sales process and staff performance as a customer sees them.", Icon: ClipboardCheck },
  { slug: "hire-a-private-detective", label: "Hire a Detective", blurb: "Services, process and pricing — how to hire a pro you can trust.", Icon: Search },
];

const PROCESS = ["Discuss your case", "Agree on the price", "Pay the first instalment (50%)", "We begin the investigation", "Final payment before results are handed over"];

const WHY = [
  { Icon: ShieldCheck, title: "Discreet consultation", desc: "Speak directly with our team about a personal matter or business concern." },
  { Icon: Search, title: "Clear scope", desc: "Discuss what can be checked, how long it may take and what it may cost." },
  { Icon: MapPin, title: "Nationwide", desc: "We take on cases across the whole of Thailand." },
];

// Informational articles for the homepage row — distinct from the six service
// cards so the section adds new content rather than duplicating them.
const ARTICLE_SLUGS = [
  "hire-a-detective-online",
  "online-fraud-investigation",
  "qualities-of-a-good-detective",
  "phone-usage-investigation",
  "trace-assets-before-lawsuit",
  "what-is-a-detective-agency",
];

export function MarketingHomeEN() {
  const services = SERVICES.map((s) => ({
    ...s,
    href: getMarketingPageEN(s.slug)?.href ?? (getServicePage("en", s.slug) ? `/en/${s.slug}` : null),
  })).filter((s) => s.href);
  const articles = ARTICLE_SLUGS.map((slug) => getMarketingPageEN(slug)).filter((p) => p != null);
  const contact = getMarketingPageEN("contact");

  return (
    <div className="dp-editorial dp-editorial-home" data-editorial-home="en">
      <MarketingJsonLd faq={FAQ_EN} lang="en" />
      {/* Hero */}
      <DetectiveHero
        editorial
        lang="en"
        caseNo="CASE FILE №DP-∞"
        statusLabel="File Open"
        recLabel="REC"
        eyebrow="Case File · Investigation Opened"
        titleLead="Professional"
        titleAccent="Private Investigators"
        titleRest="in Thailand"
        subtitle="Private investigation for personal matters and business decisions across Thailand. Speak with our team about the information you need."
        ctas={[
          // International visitors rarely have LINE: WhatsApp leads, the form is second, LINE stays available.
          { href: CONTACT.whatsappUrl, label: "Chat on WhatsApp", icon: <WhatsAppIcon className="h-5 w-5" />, className: "bg-[#178741] font-semibold text-white", external: true },
          { href: "#contact", label: "Request a consultation", icon: <ArrowRight className="h-4 w-4 order-last" />, className: "bg-primary font-semibold text-primary-foreground" },
          { href: CONTACT.lineUrl, label: "LINE", icon: <LineIcon className="h-5 w-5" />, className: "border border-border font-medium hover:bg-muted", external: true },
        ]}
        tagline="// Relentless · discreet · nationwide"
        scrollLabel="Scroll to investigate"
      />

      <CustomerJourneys lang="en" />

      {/* Services — every existing offering remains available. */}
      <section id="services" className="dp-home-services">
        <div className="dp-editorial-wrap">
          <SectionHeading eyebrow="OUR SERVICES" title="Our services" sub="Investigation services for personal and business matters." />
          <div className="dp-home-service-grid">
            {services.map((service, index) => <HomeServiceCard key={service.slug} href={service.href!} slug={service.slug} title={service.label} text={service.blurb} index={index} lang="en" />)}
          </div>

        </div>
      </section>

      <HomeProcess lang="en" steps={PROCESS} note="* If the client cancels after work has started, the deposit is non-refundable." />


      {/* Video */}
      <section className="mx-auto max-w-3xl px-4 py-16">
        <SectionHeading eyebrow="ABOUT DETECTIVE PULSE" title="About Detective Pulse" />
        <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className="group relative mt-8 block overflow-hidden rounded-xl border border-border bg-card">
          <Image src="/marketing/video-cover.png" alt="Detective Pulse intro video" width={600} height={369} sizes="(max-width: 768px) 100vw, 768px" className="h-auto w-full" />
          <span className="absolute inset-0 flex items-center justify-center bg-black/35 transition-colors group-hover:bg-black/45">
            <PlayCircle className="h-16 w-16 text-white drop-shadow-lg transition-transform group-hover:scale-110" />
          </span>
        </a>
      </section>

      {/* Why us — seals */}
      <section className="mx-auto max-w-5xl px-4 py-16">
        <SectionHeading eyebrow="WHY DETECTIVE PULSE" title="Why Detective Pulse" />
        <div className="mt-10 grid gap-8 sm:grid-cols-3">
          {WHY.map((w) => (
            <div key={w.title} className="dp-reveal text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-primary/40 bg-primary/5 text-primary shadow-[inset_0_0_0_4px_hsl(var(--primary)/0.08)]">
                <w.Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-serif text-lg font-bold">{w.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{w.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <ServiceAreas lang="en" />

      {/* Articles — field notes */}
      <section id="articles" className="dp-home-articles border-t border-border/60 bg-card/30">
        <div className="mx-auto max-w-5xl px-4 py-16">
          <SectionHeading eyebrow="INSIGHTS & STORIES" title="Articles &amp; Guides" sub="scroll →" />
          <div className="mt-8 flex gap-4 overflow-x-auto pb-3 [scrollbar-width:thin] snap-x">
            {articles.map((p, i) => (
              <Link key={p!.slug} href={p!.href} className="group w-60 shrink-0 snap-start overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/50">
                <ArticleCover slug={p!.slug} title={p!.title} index={i} lang="en" />
                <div className="p-3.5">
                  <h3 className="line-clamp-2 text-sm font-medium leading-snug group-hover:text-primary">{p!.title}</h3>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-6 text-center">
            <Link href="/en/articles" className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-primary hover:bg-primary/10">
              View all articles <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <div className="border-t border-border/60">
        <Faq items={FAQ_EN} eyebrow="QUESTIONS & ANSWERS" title="Frequently Asked Questions" />
      </div>

      {/* Contact */}
      <section id="contact" className="dp-home-contact relative overflow-hidden border-t border-border/60 bg-card/30">

        <div className="relative mx-auto max-w-3xl px-4 py-20 text-center">
          <Stamp className="mb-6">Confidential</Stamp>
          <SectionHeading eyebrow="PRIVATE CONSULTATION" title="Request a free initial consultation" sub="Leave your contact details or chat with us directly. Please omit other people's names, photos and documents." />
          <div className="mt-8">
            <LeadForm lang="en" />
          </div>
          <div className="mt-8 flex items-center justify-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            <span className="h-px w-8 bg-border" /> or chat directly <span className="h-px w-8 bg-border" />
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm">
            <TrackedLink href={CONTACT.whatsappUrl} placement="contact_section" className="inline-flex items-center gap-2 rounded-lg bg-[#178741] px-5 py-2.5 font-medium text-white hover:opacity-90"><WhatsAppIcon className="h-5 w-5" /> WhatsApp</TrackedLink>
            <TrackedLink href={CONTACT.lineUrl} placement="contact_section" className="inline-flex items-center gap-2 rounded-lg bg-[#048739] px-5 py-2.5 font-medium text-white hover:opacity-90"><LineIcon className="h-5 w-5" /> LINE</TrackedLink>
            <TrackedLink href={CONTACT.facebookUrl} placement="contact_section" className="inline-flex items-center gap-2 rounded-lg bg-[#1772e8] px-5 py-2.5 font-medium text-white hover:opacity-90"><FacebookIcon className="h-5 w-5" /> Facebook</TrackedLink>
            {contact && (
              <Link href={contact.href} className="inline-flex items-center gap-2 rounded-lg border border-primary/40 px-4 py-2.5 font-medium text-primary hover:bg-primary/10">All contact options</Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
