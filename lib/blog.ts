import fs from "node:fs";
import path from "node:path";

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  author: string;
  keywords: string[];
  content: string;
  html: string;
  faq: Array<{ question: string; answer: string }>;
  readingMinutes: number;
};

type Frontmatter = {
  title: string;
  description: string;
  date: string;
  author: string;
  keywords: string;
  faq?: string;
};

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

function readFileSafe(filePath: string) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return "";
  }
}

function parseFrontmatter(raw: string) {
  if (!raw.startsWith("---")) {
    return { frontmatter: {} as Frontmatter, markdown: raw };
  }

  const end = raw.indexOf("\n---", 3);
  if (end === -1) {
    return { frontmatter: {} as Frontmatter, markdown: raw };
  }

  const frontmatterText = raw.slice(3, end).trim();
  const markdown = raw.slice(end + 4).trim();
  const lines = frontmatterText.split("\n");

  const frontmatter: Record<string, string> = {};
  for (const line of lines) {
    const separator = line.indexOf(":");
    if (separator === -1) {
      continue;
    }
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    frontmatter[key] = value.replace(/^["']|["']$/g, "");
  }

  return { frontmatter: frontmatter as Frontmatter, markdown };
}

function markdownToHtml(markdown: string) {
  const lines = markdown.split("\n");
  const html: string[] = [];
  let inList = false;

  const closeListIfNeeded = () => {
    if (inList) {
      html.push("</ul>");
      inList = false;
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      closeListIfNeeded();
      continue;
    }

    if (trimmed.startsWith("### ")) {
      closeListIfNeeded();
      html.push(`<h3>${inlineMd(trimmed.slice(4))}</h3>`);
      continue;
    }

    if (trimmed.startsWith("## ")) {
      closeListIfNeeded();
      html.push(`<h2>${inlineMd(trimmed.slice(3))}</h2>`);
      continue;
    }

    if (trimmed.startsWith("# ")) {
      closeListIfNeeded();
      html.push(`<h1>${inlineMd(trimmed.slice(2))}</h1>`);
      continue;
    }

    if (trimmed.startsWith("- ")) {
      if (!inList) {
        html.push("<ul>");
        inList = true;
      }
      html.push(`<li>${inlineMd(trimmed.slice(2))}</li>`);
      continue;
    }

    closeListIfNeeded();
    html.push(`<p>${inlineMd(trimmed)}</p>`);
  }

  closeListIfNeeded();
  return html.join("\n");
}

function inlineMd(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
}

function estimateReadingMinutes(content: string) {
  const words = content.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

function parseFaq(raw?: string) {
  if (!raw) {
    return [] as Array<{ question: string; answer: string }>;
  }
  return raw
    .split("||")
    .map((pair) => pair.trim())
    .filter(Boolean)
    .map((pair) => {
      const [question, answer] = pair.split("::");
      return {
        question: (question ?? "").trim(),
        answer: (answer ?? "").trim(),
      };
    })
    .filter((item) => item.question && item.answer);
}

export function getBlogSlugs() {
  if (!fs.existsSync(BLOG_DIR)) {
    return [] as string[];
  }
  return fs
    .readdirSync(BLOG_DIR)
    .filter((entry) => entry.endsWith(".md"))
    .map((entry) => entry.replace(/\.md$/, ""))
    .sort();
}

export function getBlogPost(slug: string): BlogPost | null {
  const filePath = path.join(BLOG_DIR, `${slug}.md`);
  const raw = readFileSafe(filePath);
  if (!raw) {
    return null;
  }

  const { frontmatter, markdown } = parseFrontmatter(raw);
  const html = markdownToHtml(markdown);
  const faq = parseFaq(frontmatter.faq);

  return {
    slug,
    title: frontmatter.title || slug.replaceAll("-", " "),
    description: frontmatter.description || "WellStreak AI workforce article.",
    date: frontmatter.date || new Date().toISOString(),
    author: frontmatter.author || "WellStreak Editorial",
    keywords: (frontmatter.keywords || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    content: markdown,
    html,
    faq,
    readingMinutes: estimateReadingMinutes(markdown),
  };
}

export function getAllBlogPosts() {
  return getBlogSlugs()
    .map((slug) => getBlogPost(slug))
    .filter((post): post is BlogPost => Boolean(post))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

