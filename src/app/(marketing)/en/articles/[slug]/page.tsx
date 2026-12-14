import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticleCover } from "@/lib/marketing/article-category";
import { Breadcrumb } from "@/components/marketing/breadcrumb";
import { ArticleJsonLd } from "@/components/marketing/json-ld";
import { RelatedArticles } from "@/components/marketing/related-articles";
import { getPublishedArticleBySlug, getPublishedArticles } from "@/lib/marketing/articles-db";
import { CanonicalGuideNotice } from "@/components/marketing/canonical-guide-notice";
import { EditorialArticle } from "@/components/marketing/editorial-article";

export const dynamic = "force-dynamic";

export async function generateMetadata(
  { params }: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await params;
  const a = await getPublishedArticleBySlug(slug, "en");
  if (!a) return {};
  const main = a.canonicalArticle ?? a;
  const canonical = `/en/articles/${main.en_slug}`;
  const cover = getArticleCover(a.en_slug, a.en_title, "en");
  const ogImage = `https://detectivepulse.com${cover.src}`;
  return {
    title: `${a.en_title}`,
    description: a.en_description,
    alternates: { canonical, languages: { en: canonical, th: `/articles/${main.th_slug}`, ...(main.zh_slug ? { "zh-CN": `/zh/articles/${main.zh_slug}` } : {}), "x-default": canonical } },
    openGraph: {
      type: "article",
      url: `https://detectivepulse.com${canonical}`,
      title: a.en_title,
      description: a.en_description,
      siteName: "Detective Pulse",
      images: [{ url: ogImage, width: 1200, height: 675, alt: cover.alt }],
    },
    twitter: { card: "summary_large_image", title: a.en_title, description: a.en_description, images: [ogImage] },
  };
}

export default async function DbArticleEN(
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const a = await getPublishedArticleBySlug(slug, "en");
  if (!a) notFound();

  const related = (await getPublishedArticles())
    .filter((x) => x.id !== a.id)
    .slice(0, 3)
    .map((x) => ({ href: `/en/articles/${x.en_slug}`, slug: x.en_slug, title: x.en_title }));
  const cover = getArticleCover(a.en_slug, a.en_title, "en");

  return (
    <>
      {!a.canonicalArticle && <ArticleJsonLd
        headline={a.en_title}
        description={a.en_description}
        image={`https://detectivepulse.com${cover.src}`}
        url={`https://detectivepulse.com/en/articles/${a.en_slug}`}
        datePublished={a.published_at ?? undefined}
        inLanguage="en"
      />}
      <EditorialArticle
        lang="en"
        title={a.en_title}
        description={a.en_description}
        body={a.en_body}
        cover={cover}
        publishedAt={a.published_at}
        breadcrumb={<Breadcrumb items={[{ name: "Home", href: "/en" }, { name: "Articles", href: "/en/articles" }, { name: a.en_title }]} />}
        canonicalNotice={a.canonicalArticle ? <CanonicalGuideNotice lang="en" href={`/en/articles/${a.canonicalArticle.en_slug}`} title={a.canonicalArticle.en_title} /> : null}
        related={<RelatedArticles heading="Related articles" items={related} lang="en" />}
      />
    </>
  );
}
