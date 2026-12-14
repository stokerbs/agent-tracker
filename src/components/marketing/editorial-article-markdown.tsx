import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { mdComponents } from "@/components/marketing/markdown";

export interface ArticleHeading {
  id: string;
  label: string;
  depth: number;
}

interface MarkdownNode {
  type: string;
  value?: string;
  alt?: string;
  depth?: number;
  children?: MarkdownNode[];
  data?: { hProperties?: Record<string, unknown> };
}

function headingText(node: MarkdownNode): string {
  if (node.type === "html") return "";
  return node.value ?? node.alt ?? node.children?.map(headingText).join("") ?? "";
}

/** A single Markdown parse keeps the TOC and rendered heading IDs in sync. */
export function renderEditorialArticleBody(body: string) {
  const headings: ArticleHeading[] = [];
  const usedIds = new Set<string>();
  function articleHeadings() {
    return (tree: MarkdownNode) => {
      function visit(node: MarkdownNode) {
        if (node.type === "heading") {
          const label = headingText(node).trim();
          const stem = label.normalize("NFKC").toLowerCase()
            .replace(/[^\p{L}\p{N}\p{M}\s-]/gu, "").trim().replace(/\s+/g, "-") || "section";
          const base = `article-${stem}`;
          let id = base;
          let suffix = 2;
          while (usedIds.has(id)) id = `${base}-${suffix++}`;
          usedIds.add(id);
          node.data ??= {};
          node.data.hProperties = { ...node.data.hProperties, id };
          if (label && (node.depth ?? 1) <= 3) headings.push({ id, label, depth: node.depth ?? 1 });
        }
        node.children?.forEach(visit);
      }
      visit(tree);
    };
  }

  // react-markdown's synchronous renderer parses Markdown without hooks. The
  // remark transformer adds presentation IDs only; article text is untouched.
  const content = ReactMarkdown({ children: body, remarkPlugins: [remarkGfm, articleHeadings], components: mdComponents });
  return { content, headings };
}
