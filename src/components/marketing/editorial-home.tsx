import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";

type HomeLanguage = "th" | "en" | "zh";

/** Homepage-only presentation; the original service names and content remain inputs. */
export function HomeSectionHeading({ eyebrow, title, sub }: { eyebrow?: ReactNode; title: ReactNode; sub?: ReactNode }) {
  return <div className="dp-home-section-heading">
    {eyebrow && <p className="dp-editorial-eyebrow dp-home-section-eyebrow">{eyebrow}</p>}
    <h2 className="dp-editorial-title">{title}</h2>
    {sub && <p className="dp-home-section-sub">{sub}</p>}
  </div>;
}

function servicePhoto(slug: string) {
  if (/ชู้|cheating|relationship/.test(slug)) return "/marketing/articles/infidelity.jpg";
  if (/ทรัพย์|asset/.test(slug)) return "/marketing/articles/asset.jpg";
  if (/ประวัติ|background/.test(slug)) return "/marketing/articles/background.jpg";
  if (/ตามหา|find|missing/.test(slug)) return "/marketing/articles/find-person.jpg";
  if (/ไอที|cyber/.test(slug)) return "/marketing/articles/cyber.jpg";
  if (/business|diligence|on-site/.test(slug)) return "/marketing/articles/investigation.jpg";
  return "/marketing/articles/hire.jpg";
}

export function HomeServiceCard({ href, slug, title, text, index, lang }: { href: string; slug: string; title: string; text: string; index: number; lang: HomeLanguage }) {
  return <Link href={href} className="dp-home-service-card" data-home-service={slug}>
    <Image src={servicePhoto(slug)} alt="" fill sizes="(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) 50vw, 400px" className="dp-home-service-photo" />
    <span className="dp-home-service-shade" aria-hidden />
    <span className="dp-home-service-number" aria-hidden>{String(index + 1).padStart(2, "0")}</span>
    <div className="dp-home-service-copy">
      <h3>{title}</h3>
      <p>{text}</p>
      <span className="dp-home-service-more">{{ th: "รายละเอียดบริการ", en: "Explore service", zh: "了解服务" }[lang]}<ArrowRight aria-hidden size={19} /></span>
    </div>
  </Link>;
}

/** Exact original five TH/EN or six Chinese steps; presentation never rewrites terms. */
export function HomeProcess({ lang, steps, note }: { lang: HomeLanguage; steps: readonly (string | { step: string; desc: string })[]; note?: string }) {
  const t = { th: { eyebrow: "OUR PROCESS", title: "ขั้นตอนการทำงาน" }, en: { eyebrow: "OUR PROCESS", title: "How it works" }, zh: { eyebrow: "OUR PROCESS", title: "六步流程，从咨询到报告" } }[lang];
  return <section id="process" className="dp-home-process">
    <div className="dp-editorial-wrap">
      <HomeSectionHeading eyebrow={t.eyebrow} title={t.title} />
      <ol className="dp-home-process-list" data-step-count={steps.length}>
        {steps.map((step, index) => <li key={typeof step === "string" ? step : step.step}>
          <span className="dp-home-process-number" aria-hidden>{String(index + 1).padStart(2, "0")}</span>
          <div><h3>{typeof step === "string" ? step : step.step}</h3>{typeof step !== "string" && <p>{step.desc}</p>}</div>
          <ArrowRight className="dp-home-process-arrow" aria-hidden size={18} />
        </li>)}
      </ol>
      {note && <p className="dp-home-process-note">{note}</p>}
      {lang === "zh" && <Link href="/zh/how-it-works" className="dp-home-text-link">查看完整流程与收费 <ArrowRight size={16} aria-hidden /></Link>}
    </div>
  </section>;
}
