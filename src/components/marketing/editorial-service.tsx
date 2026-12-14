import Image from "next/image";
import Link from "next/link";
import { Building2, FileSearch, Network, ArrowRight, CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";
import type { PageSection, ProcessStep } from "@/lib/marketing/pages/types";
import "./editorial-service.css";

/** Presentation only: registry text, forms and structured data stay with callers. */
export function EditorialServiceHero({
  title, eyebrow, intro, breadcrumb, actions, contacts,
}: {
  title: string;
  eyebrow: string;
  intro: string;
  breadcrumb: ReactNode;
  actions: ReactNode;
  contacts?: ReactNode;
}) {
  const divider = title.indexOf(" — ");
  return (
    <section className="dp-editorial-service-hero">
      <div className="dp-editorial-service-photo" aria-hidden="true">
        <Image src="/marketing/editorial/bangkok-dusk.png" alt="" fill priority sizes="100vw" />
      </div>
      <div className="dp-editorial-wrap dp-editorial-service-hero-inner">
        <div className="dp-editorial-service-breadcrumb">{breadcrumb}</div>
        <div className="dp-editorial-service-hero-copy">
          <p className="dp-editorial-eyebrow">{eyebrow}</p>
          <h1 className="dp-editorial-title">
            {divider < 0 ? title : <>{title.slice(0, divider)}<span className="dp-editorial-service-title-accent">{title.slice(divider)}</span></>}
          </h1>
          <p className="dp-editorial-service-intro">{intro}</p>
          <div className="dp-editorial-service-actions">{actions}</div>
          {contacts && <div className="dp-editorial-service-hero-contacts">{contacts}</div>}
        </div>
      </div>
    </section>
  );
}

function ServiceSectionText({ section }: { section: PageSection }) {
  return <>
    {section.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
    {section.bullets && section.bullets.length > 0 && <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}
  </>;
}

/** Every section/paragraph/bullet renders once, in its original registry order. */
export function EditorialServiceSections({ sections }: { sections: PageSection[] }) {
  const [first, ...remaining] = sections;
  if (!first) return null;
  const icons = [Building2, Network, FileSearch];
  return <>
    <section id="service-details" className="dp-editorial-ivory dp-editorial-service-overview">
      <div className="dp-editorial-wrap dp-editorial-service-overview-inner">
        <div className="dp-editorial-service-section-heading"><h2>{first.heading}</h2><span aria-hidden="true" /></div>
        <div className="dp-editorial-service-overview-content">
          {first.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          {first.bullets && first.bullets.length > 0 && <ul className="dp-editorial-service-facts">
            {first.bullets.map((bullet, index) => {
              const Icon = icons[index % icons.length];
              return <li key={bullet}>
                <div className="dp-editorial-service-fact-marker" aria-hidden="true"><Icon strokeWidth={1.15} /><span>{String(index + 1).padStart(2, "0")}</span></div>
                <p>{bullet}</p>
              </li>;
            })}
          </ul>}
        </div>
      </div>
    </section>
    {remaining.length > 0 && <section className="dp-editorial-wrap dp-editorial-service-body">
      {remaining.map((section) => <div className="dp-editorial-service-body-section" key={section.heading}>
        <h2>{section.heading}</h2>
        <div className="dp-editorial-service-prose"><ServiceSectionText section={section} /></div>
      </div>)}
    </section>}
  </>;
}

export function EditorialServiceProcess({
  title, eyebrow, process, children,
}: {
  title: string;
  eyebrow?: string;
  process: readonly ProcessStep[];
  children?: ReactNode;
}) {
  return <section className="dp-editorial-wrap dp-editorial-service-protocol">
    <div>
      {eyebrow && <p className="dp-editorial-eyebrow">{eyebrow}</p>}
      <h2 className="dp-editorial-service-ruled-title">{title}</h2>
      <ol className="dp-editorial-service-process">
        {process.map((item, index) => <li key={item.step}>
          <span className="dp-editorial-service-step-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <div><h3>{item.step}</h3><p>{item.desc}</p></div>
        </li>)}
      </ol>
    </div>
    {children}
  </section>;
}

export function EditorialServiceDeliverables({ title, items, children }: { title: string; items: string[]; children?: ReactNode }) {
  return <aside className="dp-editorial-ivory dp-editorial-service-deliverables">
    <p className="dp-editorial-eyebrow">Detective Pulse</p>
    <h2>{title}</h2>
    <ul>{items.map((item) => <li key={item}><CheckCircle2 size={19} strokeWidth={1.4} aria-hidden="true" /><span>{item}</span></li>)}</ul>
    {children}
  </aside>;
}

export function EditorialServiceRelated({ title, items }: { title: string; items: { href: string; title: string }[] }) {
  if (items.length === 0) return null;
  return <section className="dp-editorial-wrap dp-editorial-service-related">
    <h2>{title}</h2>
    <div>{items.map((item) => <Link href={item.href} key={item.href}>{item.title}<ArrowRight size={18} aria-hidden="true" /></Link>)}</div>
  </section>;
}
