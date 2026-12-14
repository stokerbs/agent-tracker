import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticleCover } from "@/lib/marketing/article-category";
import { Breadcrumb } from "@/components/marketing/breadcrumb";
import { ArticleJsonLd } from "@/components/marketing/json-ld";
import { RelatedArticles } from "@/components/marketing/related-articles";
import { getPublishedArticleBySlug, getPublishedArticles } from "@/lib/marketing/articles-db";
import { CanonicalGuideNotice } from "@/components/marketing/canonical-guide-notice";
import { EditorialArticle } from "@/components/marketing/editorial-article";

// AI-generated articles live in the DB and publish on approval (no redeploy).
// Render dynamically (the app is already dynamic via the root layout's
// headers()), so newly-approved articles appear immediately and unknown slugs
// resolve to a clean 404 via notFound().
export const dynamic = "force-dynamic";

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const a = await getPublishedArticleBySlug(slug, "th");
  if (!a) return {};
  const main = a.canonicalArticle ?? a;
  const canonical = `/articles/${main.th_slug}`;
  const cover = getArticleCover(a.th_slug, a.th_title, "th");
  const ogImage = `https://detectivepulse.com${cover.src}`;
  return {
    title: `${a.th_title}`,
    description: a.th_description,
    alternates: { canonical, languages: { th: canonical, en: `/en/articles/${main.en_slug}`, ...(main.zh_slug ? { "zh-CN": `/zh/articles/${main.zh_slug}` } : {}), "x-default": `/en/articles/${main.en_slug}` } },
    openGraph: {
      type: "article",
      url: `https://detectivepulse.com${canonical}`,
      title: a.th_title,
      description: a.th_description,
      siteName: "Detective Pulse",
      images: [{ url: ogImage, width: 1200, height: 675, alt: cover.alt }],
    },
    twitter: { card: "summary_large_image", title: a.th_title, description: a.th_description, images: [ogImage] },
  };
}

export default async function DbArticleTH(
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const a = await getPublishedArticleBySlug(slug, "th");
  if (!a) notFound();

  const related = (await getPublishedArticles())
    .filter((x) => x.id !== a.id)
    .slice(0, 3)
    .map((x) => ({ href: `/articles/${x.th_slug}`, slug: x.th_slug, title: x.th_title }));
  const cover = getArticleCover(a.th_slug, a.th_title, "th");

  return (
    <>
      {!a.canonicalArticle && <ArticleJsonLd
        headline={a.th_title}
        description={a.th_description}
        image={`https://detectivepulse.com${cover.src}`}
        url={`https://detectivepulse.com/articles/${a.th_slug}`}
        datePublished={a.published_at ?? undefined}
        inLanguage="th"
      />}
      <EditorialArticle
        lang="th"
        title={a.th_title}
        description={a.th_description}
        body={a.th_body}
        cover={cover}
        publishedAt={a.published_at}
        breadcrumb={<Breadcrumb items={[{ name: "หน้าแรก", href: "/" }, { name: "บทความ", href: "/articles" }, { name: a.th_title }]} />}
        canonicalNotice={a.canonicalArticle ? <CanonicalGuideNotice lang="th" href={`/articles/${a.canonicalArticle.th_slug}`} title={a.canonicalArticle.th_title} /> : null}
        related={<RelatedArticles heading="บทความที่เกี่ยวข้อง" items={related} lang="th" />}
      />
    </>
  );
}
