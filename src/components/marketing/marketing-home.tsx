import "./editorial-home.css";
import { HomeSectionHeading as SectionHeading, HomeServiceCard, HomeProcess } from "@/components/marketing/editorial-home";
import { CustomerJourneys, ServiceAreas } from "@/components/marketing/customer-journeys";
/* eslint-disable @next/next/no-img-element -- the WeChat QR stays a plain <img> to preserve scannability; other images use next/image */
import Link from "next/link";
import Image from "next/image";
import {
  Search, HeartCrack, Wallet, MapPin, Smartphone, UserSearch, ShieldCheck, ClipboardCheck,
  PhoneCall, Mail, MessageCircle, ArrowRight, PlayCircle, Crosshair, Fingerprint, Star,
} from "lucide-react";
import { SiteChrome } from "@/components/marketing/site-chrome";
import { inquiryHours } from "./inquiry-hours";
import { DetectiveHero } from "@/components/marketing/detective-hero";
import { StatBand } from "@/components/marketing/stat-band";
import { Eyebrow, FileTag, Stamp, CornerTicks } from "@/components/marketing/ui";
import { ArticleCover } from "@/components/marketing/article-cover";
import { Faq } from "@/components/marketing/faq";
import { LeadForm } from "@/components/marketing/lead-form";
import { MarketingJsonLd } from "@/components/marketing/json-ld";
import { LineIcon, WhatsAppIcon, FacebookIcon, WeChatIcon } from "@/components/marketing/brand-icons";
import { TrackedLink } from "@/components/marketing/tracked-link";
import { FACTS } from "@/lib/marketing/facts";
import { getMarketingPage } from "@/lib/marketing/content";
import { getServicePage } from "@/lib/marketing/pages";
import { FAQ_TH } from "@/lib/marketing/faq";
import { CONTACT } from "@/lib/marketing/contact";

const YOUTUBE_URL = CONTACT.youtubeUrl;

export const SERVICES: { slug: string; label: string; blurb: string; Icon: typeof Search }[] = [
  { slug: "นักสืบชู้สาว", label: "นักสืบชู้สาว", blurb: "ติดตามพฤติกรรมสามี/ภรรยา สืบชู้ สืบกิ๊ก เก็บหลักฐานเพื่อใช้ในชั้นศาล", Icon: HeartCrack },
  { slug: "สืบทรัพย์สิน", label: "สืบทรัพย์สิน", blurb: "ตรวจสอบทรัพย์สินลูกหนี้ก่อนฟ้อง/บังคับคดี อย่างเป็นระบบ", Icon: Wallet },
  { slug: "เช็คประวัติบุคคล", label: "เช็คประวัติบุคคล", blurb: "ตรวจสอบประวัติ ความน่าเชื่อถือ ก่อนร่วมงานหรือทำธุรกรรม", Icon: UserSearch },
  { slug: "สืบตามหาคน", label: "สืบตามหาคน", blurb: "ติดตามคนหาย ญาติพลัดพราก ลูกหนี้หลบหนี ตามหาคนโกง", Icon: MapPin },
  { slug: "นักสืบไอที", label: "นักสืบไอที", blurb: "สืบงานบนโลกออนไลน์ โซเชียล และข้อมูลดิจิทัล", Icon: Smartphone },
  { slug: "ลูกค้าปริศนา", label: "ลูกค้าปริศนา (Mystery Shopper)", blurb: "ตรวจสอบคุณภาพการบริการและมาตรฐานการทำงานของพนักงาน จากมุมมองลูกค้าจริง", Icon: ClipboardCheck },
  { slug: "จ้างนักสืบ", label: "จ้างนักสืบ", blurb: "ขั้นตอน ราคา และวิธีเลือกนักสืบมืออาชีพที่ไว้ใจได้", Icon: Search },
];

const PROCESS = ["คุยรายละเอียดของงาน", "ตกลงราคา", "ชำระงวดแรก 50% ของราคางาน", "เริ่มทำงาน", "ชำระงวดสุดท้ายก่อนรับข้อมูล"];

const WHY = [
  { Icon: ShieldCheck, title: "เป็นความลับ", desc: "ข้อมูลทุกอย่างของลูกค้าถูกเก็บเป็นความลับอย่างเคร่งครัด" },
  { Icon: Search, title: "มืออาชีพ", desc: "ทีมนักสืบประสบการณ์สูง ทำงานเป็นระบบ รายงานข้อเท็จจริงพร้อมหลักฐานชัดเจน" },
  { Icon: MapPin, title: "ทั่วราชอาณาจักร", desc: "รับงานสืบทุกจังหวัดทั่วประเทศไทย เฝ้าไม่พลาดแม้วินาทีเดียว" },
];

// Informational articles for the homepage row — deliberately distinct from the
// six service cards above so the section adds new content, not duplicates.
const ARTICLES = [
  { slug: "จ้างนักสืบออนไลน์" },
  { slug: "การฉ้อโกงออนไลน์และบทบ" },
  { slug: "นักสืบ" },
  { slug: "บริการตรวจสอบการใช้โทร" },
  { slug: "วิธีสืบทรัพย์ก่อนฟ้อง-เ" },
  { slug: "บริษัทนักสืบ" },
];

// Verified customer reviews (from the firm's Fastwork profile).
const REVIEW_RATING = FACTS.confirmed.reviews.rating;
const REVIEW_COUNT = FACTS.confirmed.reviews.count;
const TESTIMONIALS: { name: string; date: string; stars: number; text: string }[] = [
  { name: "pingpong27", date: "07/02/2026", stars: 5, text: "รวดเร็วและข้อมูลแม่นยำแบบ 100% ทำงานเร็วกว่ากำหนดไว้มาก แจ้งว่าได้ข้อมูล 1-2 วัน แต่เวลาจริงไม่ถึงครึ่งวันได้ข้อมูลมาแล้วและครบถ้วนถูกต้อง" },
  { name: "Nattavara", date: "13/01/2026", stars: 5, text: "ตกใจกับข้อมูลที่ได้เพราะรู้ลึกพอสมควรสำหรับคนที่ให้สืบ แนะนำค่ะ" },
  { name: "ลูกค้า Fastwork", date: "10/06/2026", stars: 5, text: "ดีมากค่ะ ประทับใจทีมงาน อัพเดทตลอดเวลา ใครต้องการจ้างแนะนำเลยจริงๆค่ะ" },
  { name: "ลูกค้า Fastwork", date: "25/12/2025", stars: 4, text: "ทำงานดี ให้คำปรึกษาดี ผลงานออกมาดีเกินคาดเลย เชื่อมั่นได้ว่าไม่โกงแน่นอน" },
  { name: "plmrenpz", date: "16/10/2025", stars: 5, text: "ทำงานรอไว้ล่วงหน้าเลย ดีมากค่ะ แนะนำ" },
  { name: "ลูกค้า Fastwork", date: "15/08/2025", stars: 5, text: "มืออาชีพมากค่ะ" },
];

export function MarketingHome() {
  const services = SERVICES.map((s) => ({
    ...s,
    href: getMarketingPage(s.slug)?.href ?? (getServicePage("th", s.slug) ? `/${s.slug}` : null),
  })).filter((s) => s.href);
  const articles = ARTICLES.map((a) => ({ ...a, page: getMarketingPage(a.slug) })).filter((a) => a.page);
  const contact = getMarketingPage("ติดต่อนักสืบ");

  return (
    <SiteChrome>
      <div className="dp-editorial dp-editorial-home" data-editorial-home="th">
      <MarketingJsonLd faq={FAQ_TH} />
      {/* Hero */}
      <DetectiveHero
        editorial
        lang="th"
        caseNo="CASE FILE №DP-∞"
        statusLabel="แฟ้มเปิดอยู่"
        recLabel="REC"
        eyebrow="Case File · เปิดสำนวนสืบสวน"
        titleLead="นักสืบเอกชน"
        titleAccent="มืออาชีพ"
        titleRest="รับงานสืบทั่วราชอาณาจักร"
        subtitle={`นักสืบเอกชนประสบการณ์สูง ตั้งแต่ปี ${FACTS.confirmed.foundingYear} ทำงานภายใต้กรอบกฎหมาย รายงานพร้อมหลักฐานชัดเจน ดูแลข้อมูลของลูกค้าอย่างเป็นความลับ`}
        ctas={[
          { href: CONTACT.lineUrl, label: "ปรึกษาฟรีทาง LINE", icon: <LineIcon className="h-5 w-5" />, className: "bg-[#048739] font-medium text-white", external: true },
          { href: CONTACT.phoneTel, label: "โทรเลย", icon: <PhoneCall className="h-4 w-4" />, className: "bg-primary font-semibold text-primary-foreground" },
          { href: "#contact", label: "ช่องทางติดต่อ", icon: <ArrowRight className="h-4 w-4 order-last" />, className: "border border-border font-medium hover:bg-muted" },
        ]}
        tagline="// กัดไม่ปล่อย เฝ้าไม่ถอย คอยไม่เลิก"
        scrollLabel="เลื่อนลงเพื่อดูสำนวน"
      />

      <CustomerJourneys lang="th" />

      {/* Services — every existing offering remains available. */}
      <section id="services" className="dp-home-services">
        <div className="dp-editorial-wrap">
          <SectionHeading eyebrow="OUR SERVICES" title="บริการของเรา" sub="กัดไม่ปล่อย เฝ้าไม่ถอย คอยไม่เลิก" />
          <div className="dp-home-service-grid">
            {services.map((service, index) => <HomeServiceCard key={service.slug} href={service.href!} slug={service.slug} title={service.label} text={service.blurb} index={index} lang="th" />)}
          </div>

        </div>
      </section>

      <HomeProcess lang="th" steps={PROCESS} note="* หากผู้ว่าจ้างยกเลิกหลังเริ่มงาน จะไม่คืนเงินมัดจำ" />


      {/* Credibility stats */}
      <div className="dp-home-stats">
      <StatBand
        eyebrow="Track Record · สถิติการทำงาน"
        stats={[
          { value: new Date().getFullYear() - FACTS.confirmed.foundingYear, suffix: "+", label: "ปีประสบการณ์" },
          { value: FACTS.confirmed.closedCases, suffix: "+", label: "เคสที่ปิดไปแล้ว" },
          { value: Number(REVIEW_RATING), decimals: 1, label: "คะแนนเฉลี่ย (จาก 5)" },
          { value: FACTS.confirmed.provinces, label: "จังหวัดทั่วไทย" },
        ]}
      />
      </div>

      {/* Video */}
      <section className="mx-auto max-w-3xl px-4 py-16">
        <SectionHeading eyebrow="ABOUT DETECTIVE PULSE" title="แนะนำ Detective Pulse" />
        <a href={YOUTUBE_URL} target="_blank" rel="noopener noreferrer" className="group relative mt-8 block overflow-hidden rounded-xl border border-border bg-card">
          <Image src="/marketing/video-cover.png" alt="วิดีโอแนะนำ Detective Pulse" width={600} height={369} sizes="(max-width: 768px) 100vw, 768px" className="h-auto w-full" />
          <span className="absolute inset-0 flex items-center justify-center bg-black/35 transition-colors group-hover:bg-black/45">
            <PlayCircle className="h-16 w-16 text-white drop-shadow-lg transition-transform group-hover:scale-110" />
          </span>
        </a>
      </section>

      {/* About */}
      <section id="about" className="dp-home-about border-y border-border/60 bg-card/30">
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <SectionHeading eyebrow="OUR STORY" title="เกี่ยวกับเรา" />
          <p className="mt-6 leading-relaxed text-muted-foreground">
            นักสืบเอกชน Detective Pulse ให้บริการสืบข้อมูลด้านบุคคลและธุรกิจด้วยวิธีที่ถูกกฎหมาย เช่น สืบชู้สาวและติดตามพฤติกรรมในที่สาธารณะ ตามหาคนหายและบุคคลที่ขาดการติดต่อ ตามหาที่อยู่ปัจจุบันของลูกหนี้หรือคนโกงออนไลน์ สืบพฤติกรรมบุตรหลาน เช็คประวัติและความน่าเชื่อถือของบุคคลก่อนร่วมงาน คบหา หรือทำธุรกิจ สืบทรัพย์สินเพื่อประกอบการฟ้องหรือบังคับคดี และสืบข้อมูลบนโลกออนไลน์จากแหล่งข้อมูลเปิด — ทุกเคสทำงานภายใต้กรอบกฎหมาย PDPA และข้อมูลของลูกค้าถูกเก็บเป็นความลับ
          </p>
        </div>
      </section>

      {/* Why us — seals */}
      <section className="border-y border-border/60 bg-card/30">
        <div className="mx-auto max-w-5xl px-4 py-16">
          <SectionHeading eyebrow="WHY DETECTIVE PULSE" title="ทำไมต้องเรา" />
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
        </div>
      </section>

      {/* Reviews — verified on Fastwork */}
      <section id="reviews" className="dp-home-reviews border-y border-border/60 bg-card/30">
        <div className="mx-auto max-w-5xl px-4 py-16">
          <SectionHeading eyebrow="CUSTOMER REVIEWS · FASTWORK" title="รีวิวจากลูกค้า" sub="ขอขอบคุณลูกค้าทุกท่านที่ไว้วางใจ · เลื่อนดู →" />

          {/* Aggregate rating */}
          <div className="mx-auto mt-8 flex w-fit items-center gap-4 rounded-xl border border-primary/30 bg-primary/5 px-6 py-4">
            <span className="font-serif text-4xl font-bold text-primary">{REVIEW_RATING}</span>
            <div className="flex flex-col">
              <span className="flex gap-0.5 text-primary">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-primary text-primary" />
                ))}
              </span>
              {FACTS.confirmed.reviews.url ? (
                <a href={FACTS.confirmed.reviews.url} target="_blank" rel="noopener noreferrer" className="mt-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground underline-offset-2 hover:underline">{REVIEW_COUNT} รีวิว · {FACTS.confirmed.reviews.source} ↗</a>
              ) : (
                <span className="mt-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{REVIEW_COUNT} รีวิว · {FACTS.confirmed.reviews.source}</span>
              )}
            </div>
          </div>

          {/* Testimonials */}
          <div className="mt-8 flex items-stretch gap-4 overflow-x-auto pb-3 [scrollbar-width:thin] snap-x">
            {TESTIMONIALS.map((r, i) => (
              <figure key={i} className="relative flex w-72 shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border bg-card p-6">
                      <div className="flex items-center justify-between">
                  <span className="flex gap-0.5 text-primary">
                    {Array.from({ length: r.stars }).map((_, s) => (
                      <Star key={s} className="h-3.5 w-3.5 fill-primary text-primary" />
                    ))}
                  </span>

                </div>
                <blockquote className="mt-4 font-serif text-base leading-relaxed text-foreground/95">“{r.text}”</blockquote>
                <figcaption className="mt-auto flex items-center gap-2 pt-4 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                  <span className="h-px w-4 bg-primary/50" /> {r.name} · {r.date}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <ServiceAreas lang="th" />

      {/* Articles — field notes */}
      {articles.length > 0 && (
        <section id="articles" className="dp-home-articles mx-auto max-w-5xl px-4 py-16">
          <SectionHeading eyebrow="INSIGHTS & STORIES" title="บทความที่น่าสนใจ" sub="เลื่อนดู →" />
          <div className="mt-8 flex gap-4 overflow-x-auto pb-3 [scrollbar-width:thin] snap-x">
            {articles.map((a, i) => (
              <Link key={a.slug} href={a.page!.href} className="group w-60 shrink-0 snap-start overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/50">
                <ArticleCover slug={a.slug} title={a.page!.title} index={i} />
                <div className="p-3.5">
                  <h3 className="line-clamp-2 text-sm font-medium leading-snug group-hover:text-primary">{a.page!.title}</h3>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-6 text-center">
            <Link href="/articles" className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-primary hover:bg-primary/10">
              ดูบทความทั้งหมด <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      )}

      {/* FAQ */}
      <div className="border-t border-border/60 bg-card/30">
        <Faq items={FAQ_TH} eyebrow="QUESTIONS & ANSWERS" title="คำถามที่พบบ่อย" />
      </div>

      {/* Contact */}
      <section id="contact" className="dp-home-contact relative overflow-hidden border-t border-border/60 bg-card/30">

        <div className="relative mx-auto max-w-3xl px-4 py-20 text-center">
          <Stamp className="mb-6">Confidential</Stamp>
          <SectionHeading eyebrow="PRIVATE CONSULTATION" title="ปรึกษาเรื่องของคุณกับทีมนักสืบ" sub={"ปรึกษาเป็นการส่วนตัวและเป็นความลับ " + inquiryHours.th.detail} />
          <div className="mt-8">
            <LeadForm lang="th" />
          </div>
          <div className="mt-8 flex items-center justify-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            <span className="h-px w-8 bg-border" /> หรือทักแชทโดยตรง <span className="h-px w-8 bg-border" />
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <TrackedLink href={CONTACT.lineUrl} placement="contact_section" className="inline-flex items-center gap-2 rounded-lg bg-[#048739] px-5 py-2.5 font-medium text-white transition-opacity hover:opacity-90">
              <LineIcon className="h-5 w-5" /> LINE
            </TrackedLink>
            <TrackedLink href={CONTACT.whatsappUrl} placement="contact_section" className="inline-flex items-center gap-2 rounded-lg bg-[#178741] px-5 py-2.5 font-medium text-white transition-opacity hover:opacity-90">
              <WhatsAppIcon className="h-5 w-5" /> WhatsApp
            </TrackedLink>
            <TrackedLink href={CONTACT.facebookUrl} placement="contact_section" className="inline-flex items-center gap-2 rounded-lg bg-[#1772e8] px-5 py-2.5 font-medium text-white transition-opacity hover:opacity-90">
              <FacebookIcon className="h-5 w-5" /> Facebook
            </TrackedLink>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 text-sm">
            <TrackedLink href={CONTACT.phoneTel} placement="contact_section" className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 font-mono text-xs hover:bg-muted"><PhoneCall className="h-4 w-4 text-primary" /> {CONTACT.phoneDisplay}</TrackedLink>
            <TrackedLink href={CONTACT.mailto} placement="contact_section" className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 font-mono text-xs hover:bg-muted"><Mail className="h-4 w-4 text-primary" /> {CONTACT.email}</TrackedLink>
            {contact && (
              <Link href={contact.href} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground hover:opacity-90"><MessageCircle className="h-4 w-4" /> ช่องทางทั้งหมด</Link>
            )}
          </div>
          <div className="mt-8 inline-flex flex-col items-center gap-2 rounded-xl border border-border bg-card/50 p-4">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#07C160]"><WeChatIcon className="h-4 w-4" /> WeChat</span>
            <img src="/marketing/btn-wechat.jpg" alt="WeChat QR code" className="h-28 w-28 rounded-md border border-border" />
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">สแกนเพื่อเพิ่มเพื่อน</span>
          </div>
        </div>
      </section>
      </div>
    </SiteChrome>
  );
}
