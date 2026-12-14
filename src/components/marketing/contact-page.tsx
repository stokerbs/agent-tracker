import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ContactExperience } from "./contact-experience";
import { mdComponents } from "@/components/marketing/markdown";
import type { MarketingPage } from "@/lib/marketing/content";
import "./contact-design.css";

/** Contact design is shared across languages; migrated SEO content stays readable below it. */
export function ContactPage({ page, lang }: { page: MarketingPage; lang: "th" | "en" }) {
  return <>
    <ContactExperience lang={lang} />
    <section className="dp-contact-legacy" aria-label={lang === "th" ? "ข้อมูลการติดต่อเพิ่มเติม" : "More contact information"}>
      <h2>{lang === "th" ? "ข้อมูลการติดต่อและบริการ" : "More about contacting our team"}</h2>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>{page.body}</ReactMarkdown>
    </section>
  </>;
}
