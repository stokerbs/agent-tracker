import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { renderEditorialArticleBody } from "./editorial-article-markdown";

describe("editorial article reading navigation", () => {
  it("links Thai, English and Chinese contents to the rendered headings", () => {
    const { content, headings } = renderEditorialArticleBody("# ขั้นตอนเดิม\n\nข้อความเดิม\n\n## Before **hiring**\n\n## 咨询步骤\n\n#### รายละเอียดเพิ่มเติม");
    const html = renderToStaticMarkup(content);
    expect(headings.map(h => h.label)).toEqual(["ขั้นตอนเดิม", "Before hiring", "咨询步骤"]);
    for (const heading of headings) expect(html).toContain(`id="${heading.id}"`);
    expect(html).not.toContain("<h1");
    expect(html).toContain("ข้อความเดิม");
    expect(html).toContain("รายละเอียดเพิ่มเติม");
  });

  it("keeps duplicate and punctuation-only headings unique without changing their text", () => {
    const body = "## Report\n\n## Report\n\n## Report-2\n\n## ???\n\n## ???";
    const first = renderEditorialArticleBody(body);
    const second = renderEditorialArticleBody(body);
    expect(new Set(first.headings.map(h => h.id)).size).toBe(5);
    expect(first.headings).toEqual(second.headings);
    expect(first.headings.map(h => h.label)).toEqual(["Report", "Report", "Report-2", "???", "???"]);
    const html = renderToStaticMarkup(first.content);
    for (const heading of first.headings) expect(html).toContain(`id="${heading.id}"`);
  });

  it("does not turn code samples into navigation headings", () => {
    const { content, headings } = renderEditorialArticleBody("ข้อความบทความ\n\n```md\n## Not a section\n```\n\n## Actual section");
    expect(headings.map(h => h.label)).toEqual(["Actual section"]);
    expect(renderToStaticMarkup(content)).toContain("Not a section");
  });
});
