import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowRight, ChevronDown, List, MessageCircle } from "lucide-react";
import { CONTACT } from "@/lib/marketing/contact";
import { TrackedLink } from "@/components/marketing/tracked-link";
import { WeChatCta } from "@/components/marketing/zh/wechat-cta";
import { renderEditorialArticleBody, type ArticleHeading } from "./editorial-article-markdown";
import "./editorial-article.css";

type ArticleLanguage = "th" | "en" | "zh";

const COPY = {
  th: {
    eyebrow: "บทความและคำแนะนำ", toc: "สารบัญบทความ", published: "เผยแพร่", read: "อ่านบทความ",
    question: "มีประเด็นที่ต้องการตรวจสอบ?", description: "พูดคุยกับทีมเกี่ยวกับข้อมูลที่คุณต้องการทราบ และบริการที่เหมาะกับคุณ",
    consultation: "ปรึกษาเบื้องต้น", contact: "/ติดต่อนักสืบ#contact", channel: "สอบถามทาง LINE", after: "พูดคุยกับทีมของเรา",
  },
  en: {
    eyebrow: "Articles & guides", toc: "In this article", published: "Published", read: "Read article",
    question: "Have a question to investigate?", description: "Talk to our team about the information you need and the right next step.",
    consultation: "Initial consultation", contact: "/en/contact#contact", channel: "Talk on WhatsApp", after: "Talk to our team",
  },
  zh: {
    eyebrow: "文章与指南", toc: "文章目录", published: "发布日期", read: "阅读全文",
    question: "有需要核实的问题？", description: "与团队沟通您的咨询目标，了解适合的服务与下一步。",
    consultation: "初步咨询", contact: "/zh/contact#intake", channel: "微信咨询", after: "咨询团队",
  },
} as const;

interface EditorialArticleProps {
  lang: ArticleLanguage;
  title: string;
  description?: string | null;
  body: string;
  cover: { src: string; alt: string };
  publishedAt?: string | null;
  breadcrumb: ReactNode;
  canonicalNotice?: ReactNode;
  related?: ReactNode;
  relatedService?: ReactNode;
}

function Contents({ headings, label }: { headings: ArticleHeading[]; label: string }) {
  return <nav aria-label={label}>
    <ol className="dp-article-toc-list">
      {headings.map((heading, index) => <li key={heading.id} className={heading.depth === 3 ? "dp-article-toc-subsection" : undefined}>
        <a href={`#${heading.id}`}>
          <span className="dp-article-toc-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span>{heading.label}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </a>
      </li>)}
    </ol>
  </nav>;
}

function Consultation({ lang }: { lang: ArticleLanguage }) {
  const copy = COPY[lang];
  return <aside className="dp-article-consultation" aria-label={copy.after}>
    <MessageCircle size={35} strokeWidth={1.2} aria-hidden="true" />
    <h2>{copy.question}</h2>
    <p>{copy.description}</p>
    <Link href={copy.contact} className="dp-editorial-primary dp-article-consultation-primary">{copy.consultation}<ArrowRight size={17} aria-hidden="true" /></Link>
    {lang === "zh"
      ? <WeChatCta placement="service" label={copy.channel} variant="secondary" className="dp-article-channel" />
      : <TrackedLink href={lang === "th" ? CONTACT.lineUrl : CONTACT.whatsappUrl} placement="inline" className="dp-article-channel">{copy.channel}<ArrowRight size={15} aria-hidden="true" /></TrackedLink>}
  </aside>;
}

export function EditorialArticle({ lang, title, description, body, cover, publishedAt, breadcrumb, canonicalNotice, related, relatedService }: EditorialArticleProps) {
  const copy = COPY[lang];
  const { content, headings } = renderEditorialArticleBody(body);
  const date = publishedAt ? new Date(publishedAt) : null;
  const validDate = date && !Number.isNaN(date.getTime()) ? date : null;

  return <div className="dp-editorial dp-editorial-article" lang={lang === "zh" ? "zh-CN" : lang}>
    <article>
      <header className="dp-article-masthead">
        <div className="dp-article-masthead-media">
          <Image src={cover.src} alt={cover.alt} fill priority sizes="(max-width: 767px) 100vw, 65vw" className="dp-article-cover" />
        </div>
        <div className="dp-editorial-wrap dp-article-masthead-inner">
          <div className="dp-article-breadcrumb">{breadcrumb}</div>
          <div className="dp-article-heading">
            <p className="dp-editorial-eyebrow dp-article-eyebrow">{copy.eyebrow}<span aria-hidden="true" /></p>
            <h1>{title}</h1>
            {description && <p className="dp-article-deck">{description}</p>}
            <div className="dp-article-meta">
              {validDate && <time dateTime={publishedAt!}>{copy.published} {new Intl.DateTimeFormat(lang === "zh" ? "zh-CN" : lang, { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Bangkok" }).format(validDate)}</time>}
              <a href="#article-reading">{copy.read}<ArrowDown size={13} aria-hidden="true" /></a>
            </div>
          </div>
        </div>
      </header>

      <section id="article-reading" className="dp-editorial-ivory dp-article-reading">
        <div className={`dp-editorial-wrap dp-article-reading-grid${headings.length ? "" : " dp-article-without-toc"}`}>
          {headings.length > 0 && <>
            <aside className="dp-article-toc-desktop">
              <div className="dp-article-toc-sticky">
                <h2>{copy.toc}<span aria-hidden="true" /></h2>
                <Contents headings={headings} label={copy.toc} />
              </div>
            </aside>
            <details className="dp-article-toc-mobile">
              <summary><List size={19} aria-hidden="true" /><span>{copy.toc}</span><ChevronDown size={17} aria-hidden="true" /></summary>
              <Contents headings={headings} label={copy.toc} />
            </details>
          </>}
          <div className="dp-article-reading-main">
            {canonicalNotice && <div className="dp-article-canonical-notice">{canonicalNotice}</div>}
            <div className="dp-article-prose">{content}</div>
            {relatedService && <div className="dp-article-related-service">{relatedService}</div>}
          </div>
          <div className="dp-article-consultation-column"><Consultation lang={lang} /></div>
        </div>
      </section>
    </article>
    {related && <div className="dp-article-related"><div className="dp-editorial-wrap">{related}</div></div>}
  </div>;
}
