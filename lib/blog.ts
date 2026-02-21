import fs from "node:fs";
import path from "node:path";

export type BlogKeywordLevel = "core" | "mid_tail" | "long_tail";
export type BlogPublishStatus = "published" | "draft";

export const BLOG_CLUSTER_GROUPS = [
  "cluster_ai_sales",
  "cluster_ai_hr",
  "cluster_ai_support",
  "cluster_industry_use_cases",
  "cluster_roi_cost_savings",
  "cluster_ai_vs_human",
  "cluster_ai_for_smes",
  "cluster_ai_real_estate",
] as const;

export type BlogClusterGroup = (typeof BLOG_CLUSTER_GROUPS)[number];

export type BlogFaq = {
  question: string;
  answer: string;
};

export type BlogExternalReference = {
  label: string;
  url: string;
};

export type BlogSchemaSet = {
  article: Record<string, unknown>;
  faq: Record<string, unknown> | null;
  breadcrumb: Record<string, unknown>;
};

export type BlogPostSummary = {
  slug: string;
  title: string;
  description: string;
  date: string;
  author: string;
  keywords: string[];
  readingMinutes: number;
  wordCount: number;
  category: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  seoScore: number;
  publishStatus: BlogPublishStatus;
  clusterGroup: BlogClusterGroup;
  keywordLevel: BlogKeywordLevel;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  internalLinks: string[];
  externalReferences: BlogExternalReference[];
};

export type BlogPost = BlogPostSummary & {
  content: string;
  html: string;
  faq: BlogFaq[];
  schemas: BlogSchemaSet;
  relatedArticles: Array<{ slug: string; title: string }>;
};

type Frontmatter = {
  title?: string;
  description?: string;
  date?: string;
  author?: string;
  keywords?: string;
  category?: string;
  primary_keyword?: string;
  secondary_keywords?: string;
  cluster_group?: BlogClusterGroup;
  keyword_level?: BlogKeywordLevel;
  publish_status?: BlogPublishStatus;
  faq?: string;
};

type BlogDescriptor = {
  id: string;
  slug: string;
  title: string;
  description: string;
  date: string;
  author: string;
  category: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  clusterGroup: BlogClusterGroup;
  keywordLevel: BlogKeywordLevel;
  publishStatus: BlogPublishStatus;
  targetWordCount: number;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  internalLinks: string[];
  externalReferences: BlogExternalReference[];
  roiFocus: string;
  audience: string;
  industry: string;
  geo: string;
};

type KeywordClusterDefinition = {
  key: BlogClusterGroup;
  label: string;
  category: string;
  personas: string[];
  coreTerms: string[];
  secondaryTerms: string[];
  industries: string[];
};

type ProgrammaticQueueInput = {
  count: number;
  clusterGroup?: BlogClusterGroup;
  keywordLevel?: BlogKeywordLevel;
};

export type ProgrammaticQueueItem = {
  title: string;
  slug: string;
  category: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  wordCount: number;
  seoScore: number;
  publishStatus: BlogPublishStatus;
  clusterGroup: BlogClusterGroup;
  keywordLevel: BlogKeywordLevel;
  seoTitle: string;
  seoDescription: string;
};

export type BlogClusterPerformance = {
  clusterGroup: BlogClusterGroup;
  label: string;
  articleCount: number;
  avgSeoScore: number;
  estimatedTrafficIndex: number;
  priority: "high" | "medium" | "low";
};

export type BlogPerformanceSnapshot = {
  totalArticles: number;
  estimatedMonthlyOrganicVisits: number;
  clusterPerformance: BlogClusterPerformance[];
  topPages: Array<{ slug: string; title: string; seoScore: number; keywordLevel: BlogKeywordLevel }>;
  refreshQueue: Array<{ slug: string; title: string; reason: string }>;
};

const BASE_URL = "https://wellstreakai.com";
const BLOG_DIR = path.join(process.cwd(), "content", "blog");
const DEFAULT_AUTHOR = "Well Streak Editorial";

const INTERNAL_AUTHORITY_LINKS = [
  "/hire-ai-employee",
  "/ai-sales-employee",
  "/ai-hr-automation",
  "/ai-support-automation",
  "/pricing",
  "/demo",
  "/ai-employee-roi-calculator",
  "/ai-workforce-cost-comparison",
  "/ai-readiness-audit",
] as const;

const EXTERNAL_REFERENCES: BlogExternalReference[] = [
  {
    label: "McKinsey - The Economic Potential of Generative AI",
    url: "https://www.mckinsey.com/capabilities/mckinsey-digital/our-insights/the-economic-potential-of-generative-ai-the-next-productivity-frontier",
  },
  { label: "Gartner - AI and Automation Research", url: "https://www.gartner.com/en/topics/artificial-intelligence" },
  { label: "Statista - AI Market Revenue", url: "https://www.statista.com/outlook/tmo/artificial-intelligence/worldwide" },
  { label: "World Economic Forum - Future of Jobs", url: "https://www.weforum.org/publications/the-future-of-jobs-report-2023/" },
];

const KEYWORD_CLUSTERS: KeywordClusterDefinition[] = [
  {
    key: "cluster_ai_sales",
    label: "Cluster 1: AI Sales",
    category: "AI Sales",
    personas: ["sales heads", "revenue managers", "founders"],
    coreTerms: ["ai sales employee", "ai lead qualification software", "ai sales automation"],
    secondaryTerms: ["deal velocity", "objection handling", "pipeline conversion"],
    industries: ["saas", "agencies", "real estate", "consulting"],
  },
  {
    key: "cluster_ai_hr",
    label: "Cluster 2: AI HR",
    category: "AI HR",
    personas: ["hr managers", "founders", "operations managers"],
    coreTerms: ["ai hr automation", "ai hiring assistant", "ai candidate screening"],
    secondaryTerms: ["time to shortlist", "interview scheduling", "hiring quality score"],
    industries: ["startups", "education", "healthcare", "services"],
  },
  {
    key: "cluster_ai_support",
    label: "Cluster 3: AI Support",
    category: "AI Support",
    personas: ["support leads", "customer success managers", "operations managers"],
    coreTerms: ["ai support automation", "ai customer support software", "ai ticket routing"],
    secondaryTerms: ["resolution time", "customer retention", "sentiment recovery"],
    industries: ["ecommerce", "saas", "services", "agencies"],
  },
  {
    key: "cluster_industry_use_cases",
    label: "Cluster 4: Industry Use Cases",
    category: "Industry Use Cases",
    personas: ["founders", "marketing leads", "operators"],
    coreTerms: ["ai for real estate teams", "ai for healthcare", "ai for education"],
    secondaryTerms: ["industry workflow", "use case framework", "vertical implementation"],
    industries: ["real estate", "healthcare", "education", "construction"],
  },
  {
    key: "cluster_roi_cost_savings",
    label: "Cluster 5: ROI and Cost Savings",
    category: "ROI and Cost",
    personas: ["founders", "finance teams", "revops"],
    coreTerms: ["ai employee roi", "cost of ai employees vs staff", "ai automation cost savings"],
    secondaryTerms: ["payback period", "opex reduction", "pipeline value"],
    industries: ["smes", "startups", "agencies", "saas"],
  },
  {
    key: "cluster_ai_vs_human",
    label: "Cluster 6: AI vs Human Debate",
    category: "AI vs Human",
    personas: ["founders", "operations managers", "decision makers"],
    coreTerms: ["ai vs human sales", "can ai replace staff", "ai workforce comparison"],
    secondaryTerms: ["hybrid model", "risk controls", "quality governance"],
    industries: ["sales teams", "support teams", "hr teams", "operations"],
  },
  {
    key: "cluster_ai_for_smes",
    label: "Cluster 7: AI for SMEs",
    category: "AI for SMEs",
    personas: ["smb founders", "small business operators", "agency owners"],
    coreTerms: ["ai for smes", "ai workforce for small business", "digital workforce software"],
    secondaryTerms: ["quick deployment", "owner-led setup", "affordable automation"],
    industries: ["smes", "local businesses", "agencies", "coaching"],
  },
  {
    key: "cluster_ai_real_estate",
    label: "Cluster 8: AI Real Estate Automation",
    category: "AI Real Estate",
    personas: ["real estate founders", "brokerage operators", "sales leaders"],
    coreTerms: ["ai for real estate teams", "real estate ai automation", "ai lead qualification real estate"],
    secondaryTerms: ["listing response speed", "visit booking automation", "broker productivity"],
    industries: ["real estate", "brokerages", "property advisory", "developers"],
  },
];

const PILLAR_TOPICS = [
  { title: "Complete Guide to AI Employees", keyword: "ai employee", cluster: "cluster_ai_for_smes" as BlogClusterGroup, industry: "smes" },
  { title: "AI Workforce for SMEs", keyword: "ai workforce platform", cluster: "cluster_ai_for_smes" as BlogClusterGroup, industry: "smes" },
  { title: "AI in Real Estate Automation", keyword: "ai for real estate teams", cluster: "cluster_ai_real_estate" as BlogClusterGroup, industry: "real estate" },
  { title: "AI Sales Team Replacement", keyword: "ai sales automation", cluster: "cluster_ai_sales" as BlogClusterGroup, industry: "sales teams" },
  { title: "AI HR and Recruitment Automation", keyword: "ai hr automation", cluster: "cluster_ai_hr" as BlogClusterGroup, industry: "hr operations" },
  { title: "AI Customer Support Revolution", keyword: "ai support automation", cluster: "cluster_ai_support" as BlogClusterGroup, industry: "support operations" },
  { title: "Cost Comparison AI vs Human Staff", keyword: "cost of ai employees vs staff", cluster: "cluster_roi_cost_savings" as BlogClusterGroup, industry: "business operations" },
  { title: "Building an AI Operations Layer", keyword: "ai operations layer", cluster: "cluster_ai_vs_human" as BlogClusterGroup, industry: "operations" },
  { title: "Future of Digital Workforce", keyword: "digital workforce software", cluster: "cluster_ai_vs_human" as BlogClusterGroup, industry: "global business" },
  { title: "AI for WhatsApp and Instagram Business", keyword: "whatsapp ai automation", cluster: "cluster_industry_use_cases" as BlogClusterGroup, industry: "social commerce" },
];

const MID_TAIL_KEYWORDS = [
  "ai sales employee",
  "ai hr software",
  "ai support automation",
  "hire ai for real estate",
  "ai for small businesses",
  "ai whatsapp automation",
  "ai lead qualification software",
  "ai hiring assistant",
  "ai workforce platform",
  "ai operations software",
  "ai staff software",
  "digital employees for business",
];

const LONG_TAIL_TEMPLATES = [
  "How to hire AI employee for {industry} in {geo}",
  "Best AI employee software for {persona} in {geo}",
  "AI HR screening automation tools for {industry}",
  "AI vs human sales comparison for {industry}",
  "AI support system for WhatsApp business in {geo}",
  "Cost of AI employees vs staff for {industry}",
  "Can AI replace {role} in {industry}",
  "AI employee ROI calculator for {persona}",
  "AI workforce platform for {industry} teams in {geo}",
  "Digital workforce software for {industry} in {geo}",
];

const GEO_MARKETS = [
  "India",
  "USA",
  "UK",
  "Dubai",
  "Singapore",
  "Canada",
  "Australia",
  "Germany",
  "Saudi Arabia",
  "South Africa",
];

const INDUSTRY_VERTICALS = [
  "real estate",
  "healthcare",
  "education",
  "e-commerce",
  "saas",
  "construction",
  "agencies",
  "professional services",
];

const PERSONA_SET = [
  "founders",
  "operations managers",
  "sales heads",
  "marketing leads",
  "customer success teams",
  "hr leaders",
];

const ROLE_SET = [
  "sales teams",
  "support teams",
  "hr teams",
  "operations teams",
];

const SYNTHETIC_TARGET_COUNTS = {
  midTail: 260,
  longTail: 780,
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function titleCase(value: string) {
  return value
    .split(" ")
    .map((part) => (part ? `${part[0]?.toUpperCase() ?? ""}${part.slice(1)}` : part))
    .join(" ");
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function trimTo(value: string, max: number) {
  if (value.length <= max) {
    return value;
  }
  return `${value.slice(0, Math.max(0, max - 3)).trim()}...`;
}

function pickByIndex<T>(list: T[], index: number, offset = 0): T {
  return list[(index + offset) % list.length] as T;
}

function clusterLabel(clusterGroup: BlogClusterGroup) {
  return KEYWORD_CLUSTERS.find((item) => item.key === clusterGroup)?.label ?? clusterGroup;
}

function computeSeoScore(input: {
  keywordLevel: BlogKeywordLevel;
  wordCount: number;
  keywordCount: number;
  internalLinkCount: number;
  hasFaq: boolean;
  hasTable: boolean;
}) {
  let score = 62;
  score += input.keywordLevel === "core" ? 10 : input.keywordLevel === "mid_tail" ? 8 : 6;
  score += input.wordCount >= 5000 ? 10 : input.wordCount >= 2200 ? 8 : input.wordCount >= 1500 ? 7 : 3;
  score += Math.min(input.keywordCount, 8);
  score += Math.min(input.internalLinkCount, 8);
  if (input.hasFaq) {
    score += 3;
  }
  if (input.hasTable) {
    score += 3;
  }
  return clamp(Math.round(score), 65, 99);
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
  const frontmatter: Record<string, string> = {};
  frontmatterText.split("\n").forEach((line) => {
    const separator = line.indexOf(":");
    if (separator === -1) {
      return;
    }
    const key = line.slice(0, separator).trim();
    const value = line.slice(separator + 1).trim();
    frontmatter[key] = value.replace(/^["']|["']$/g, "");
  });

  return {
    frontmatter: frontmatter as Frontmatter,
    markdown,
  };
}

function inlineMd(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
}

function countWords(text: string) {
  return text
    .replace(/[#*`>|-]/g, " ")
    .split(/\s+/)
    .map((word) => word.trim())
    .filter(Boolean).length;
}

function estimateReadingMinutesByWords(words: number) {
  return Math.max(1, Math.round(words / 220));
}

function markdownToHtml(markdown: string) {
  const lines = markdown.split("\n");
  const html: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      html.push("</ul>");
      inList = false;
    }
  };

  for (let i = 0; i < lines.length; i += 1) {
    const current = lines[i]?.trim() ?? "";
    const next = lines[i + 1]?.trim() ?? "";

    if (!current) {
      closeList();
      continue;
    }

    if (current.startsWith("|") && next.includes("|---")) {
      closeList();
      const tableRows: string[] = [current];
      i += 2;
      while (i < lines.length && (lines[i]?.trim() ?? "").startsWith("|")) {
        tableRows.push(lines[i]!.trim());
        i += 1;
      }
      i -= 1;
      const headers = tableRows[0]
        .split("|")
        .map((cell) => cell.trim())
        .filter(Boolean);
      const bodyRows = tableRows.slice(1).map((row) =>
        row
          .split("|")
          .map((cell) => cell.trim())
          .filter(Boolean),
      );
      html.push('<table class="blog-table"><thead><tr>');
      headers.forEach((header) => html.push(`<th>${inlineMd(header)}</th>`));
      html.push("</tr></thead><tbody>");
      bodyRows.forEach((row) => {
        html.push("<tr>");
        row.forEach((cell) => html.push(`<td>${inlineMd(cell)}</td>`));
        html.push("</tr>");
      });
      html.push("</tbody></table>");
      continue;
    }

    if (current.startsWith("### ")) {
      closeList();
      html.push(`<h3>${inlineMd(current.slice(4))}</h3>`);
      continue;
    }
    if (current.startsWith("## ")) {
      closeList();
      html.push(`<h2>${inlineMd(current.slice(3))}</h2>`);
      continue;
    }
    if (current.startsWith("# ")) {
      closeList();
      html.push(`<h1>${inlineMd(current.slice(2))}</h1>`);
      continue;
    }
    if (current.startsWith("- ")) {
      if (!inList) {
        html.push("<ul>");
        inList = true;
      }
      html.push(`<li>${inlineMd(current.slice(2))}</li>`);
      continue;
    }

    closeList();
    html.push(`<p>${inlineMd(current)}</p>`);
  }

  closeList();
  return html.join("\n");
}

function parseFaq(raw?: string) {
  if (!raw) {
    return [] as BlogFaq[];
  }
  return raw
    .split("||")
    .map((item) => item.trim())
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

function buildSeoTitle(title: string, primaryKeyword: string) {
  const normalized = title.includes(primaryKeyword) ? title : `${title} | ${titleCase(primaryKeyword)}`;
  return trimTo(normalized, 60);
}

function buildSeoDescription(primaryKeyword: string, audience: string, industry: string) {
  return trimTo(
    `Learn ${primaryKeyword} strategy for ${audience} in ${industry}. Includes ROI models, workflow templates, and implementation steps with Well Streak AI.`,
    155,
  );
}

function buildFaqSet(descriptor: BlogDescriptor): BlogFaq[] {
  return [
    {
      question: `How does ${descriptor.primaryKeyword} improve business productivity?`,
      answer:
        "It compresses response latency, increases process consistency, and turns repetitive manual workflows into measurable automation loops.",
    },
    {
      question: "Can SMEs deploy this without a technical team?",
      answer:
        "Yes. A structured onboarding model with predefined role prompts and integration checklists allows non-technical teams to deploy quickly.",
    },
    {
      question: "What KPI should be tracked in the first 30 days?",
      answer:
        "Track response speed, qualification quality, conversion ratio, escalation quality, and revenue influence to validate deployment quality.",
    },
    {
      question: "How is Well Streak AI different from generic chatbot tools?",
      answer:
        "Well Streak AI uses role-specific digital employees, objective logic, memory layers, and analytics-driven workflow optimization.",
    },
  ];
}

function buildParagraph(descriptor: BlogDescriptor, section: string, index: number) {
  const role = descriptor.clusterGroup.includes("sales")
    ? "Sales AI"
    : descriptor.clusterGroup.includes("hr")
      ? "HR AI"
      : descriptor.clusterGroup.includes("support")
        ? "Support AI"
        : "AI workforce";
  return `${section} ${index + 1}: In ${descriptor.industry}, teams adopting ${descriptor.primaryKeyword} often see improved operational rhythm when ${role} is configured with strict objectives, KPI checkpoints, and escalation boundaries. Instead of generic chat responses, the system executes intent detection, route selection, and next-step recommendations tied to measurable conversion and resolution targets. This creates compounding efficiency because each conversation is treated as a business process unit with expected output, accountability signal, and follow-up path.`;
}

function buildDepthBlocks(descriptor: BlogDescriptor, count: number) {
  const blocks: string[] = [];
  for (let i = 0; i < count; i += 1) {
    blocks.push(`### Operational Playbook ${i + 1}`);
    blocks.push(buildParagraph(descriptor, "Execution framework", i));
    blocks.push(buildParagraph(descriptor, "Measurement model", i));
  }
  return blocks;
}

function buildComparisonTable() {
  return [
    "| Model | Monthly Cost Range | Response SLA | Lead/Issue Coverage | Management Overhead |",
    "| --- | --- | --- | --- | --- |",
    "| Traditional staff-only workflow | High and fixed | Variable | Limited by shift capacity | High |",
    "| Generic chatbot setup | Low to moderate | Fast but inconsistent | Basic FAQ-level | Medium |",
    "| Well Streak AI digital workforce | Predictable and scalable | Fast and governed | Sales + Support + HR workflow depth | Low to medium |",
  ].join("\n");
}

function buildRoiSection(descriptor: BlogDescriptor) {
  const baselineRevenue = descriptor.keywordLevel === "core" ? 2500000 : descriptor.keywordLevel === "mid_tail" ? 1200000 : 650000;
  const closeLift = descriptor.keywordLevel === "core" ? 0.18 : descriptor.keywordLevel === "mid_tail" ? 0.14 : 0.1;
  const expectedGain = Math.round(baselineRevenue * closeLift);
  const monthlySavings = descriptor.keywordLevel === "core" ? 120000 : descriptor.keywordLevel === "mid_tail" ? 78000 : 52000;
  return [
    "## ROI and Productivity Model",
    `For planning, use a baseline influenced revenue of INR ${baselineRevenue.toLocaleString("en-IN")} and apply a conservative uplift factor based on faster response and better qualification. In this scenario, estimated monthly influenced revenue is INR ${expectedGain.toLocaleString("en-IN")}.`,
    `Pair that with workflow savings from reduced repetitive support and follow-up labor. A realistic operating model for ${descriptor.audience} in ${descriptor.geo} can target INR ${monthlySavings.toLocaleString("en-IN")} in monthly efficiency savings, subject to deployment quality and manager review discipline.`,
    "### ROI Formula",
    "- Expected Revenue Influence = Pipeline Value x Close Probability Lift",
    "- Cost Savings = Manual Hours Reduced x Fully Loaded Hourly Cost",
    "- Total ROI = (Expected Revenue Influence + Cost Savings - Platform Cost) / Platform Cost",
  ].join("\n");
}

function buildInternalLinksSection(descriptor: BlogDescriptor, related: Array<{ slug: string; title: string }>) {
  const authority = INTERNAL_AUTHORITY_LINKS.map((href) => `- [${href.replace("/", "").replace(/-/g, " ") || "home"}](${href})`);
  const relatedLinks = related.map((item) => `- [${item.title}](/blog/${item.slug})`);
  return [
    "## Internal Implementation Links",
    "Use these pages to move from research to deployment:",
    ...authority,
    "### Related Cluster Reading",
    ...(relatedLinks.length > 0 ? relatedLinks : ["- No related posts available yet."]),
  ].join("\n");
}

function buildExternalReferenceSection() {
  return [
    "## Data and Authority References",
    ...EXTERNAL_REFERENCES.map((reference) => `- [${reference.label}](${reference.url})`),
  ].join("\n");
}

function buildCtaSection() {
  return [
    "## Conclusion and Next Action",
    "Well Streak AI is built for measurable outcomes, not generic automation vanity metrics.",
    "**Hire Your AI Employee Today** and deploy a role-driven AI workforce with conversion-safe workflows.",
    "**Start 7-Day Free Trial** and benchmark productivity gains against your current process.",
    "**See How AI Workforce Can Save INR 70,000/month** using the ROI and cost comparison tools.",
    "- [Start Free Trial](/signup)",
    "- [View Pricing](/pricing)",
    "- [Book Demo](/demo)",
  ].join("\n");
}

function buildSyntheticMarkdown(descriptor: BlogDescriptor, related: Array<{ slug: string; title: string }>) {
  const depthCount =
    descriptor.keywordLevel === "core"
      ? 36
      : descriptor.keywordLevel === "mid_tail"
        ? 14
        : 8;

  const faq = buildFaqSet(descriptor);
  const sections = [
    `# ${descriptor.title}`,
    "",
    "## Executive Summary",
    `This guide targets ${descriptor.primaryKeyword} with a practical implementation model for ${descriptor.audience}. The objective is to convert strategy into a reliable workflow system that improves conversion velocity, hiring quality, or support throughput without operational chaos.`,
    `In ${descriptor.geo}, teams in ${descriptor.industry} are deploying AI workforce models to protect margins while scaling service quality. Well Streak AI supports this through role-based employees, structured memory, and channel-governed execution.`,
    "",
    "## Problem Statement",
    `Most teams attempting automation struggle with disconnected tools, inconsistent responses, and no KPI accountability. ${descriptor.primaryKeyword} fails when the system is treated like a generic bot instead of an operations layer.`,
    "",
    "## Solution Framework",
    `The right model combines role-specific workflows, objective checkpoints, escalation control, and measurable business outcomes. For ${descriptor.clusterGroup.replace("cluster_", "").replace(/_/g, " ")}, this means every interaction should advance a clear next action and route correctly across teams.`,
    "",
    "### Core Workflow Logic",
    "- Define role objective and KPI ownership.",
    "- Configure knowledge and policy context.",
    "- Route by intent, urgency, and risk level.",
    "- Track conversion or resolution outcomes per channel.",
    "- Run weekly optimization based on quality and ROI metrics.",
    "",
    "## Comparison Table",
    buildComparisonTable(),
    "",
    buildRoiSection(descriptor),
    "",
    "## Execution Depth",
    ...buildDepthBlocks(descriptor, depthCount),
    "",
    buildInternalLinksSection(descriptor, related),
    "",
    buildExternalReferenceSection(),
    "",
    "## FAQ",
    ...faq.flatMap((item) => [`### ${item.question}`, item.answer]),
    "",
    buildCtaSection(),
  ];

  return sections.join("\n");
}

function buildArticleSchema(post: BlogPost) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.seoTitle,
    description: post.seoDescription,
    datePublished: post.date,
    dateModified: post.date,
    keywords: post.keywords.join(", "),
    mainEntityOfPage: `${BASE_URL}/blog/${post.slug}`,
    author: {
      "@type": "Organization",
      name: post.author,
    },
    publisher: {
      "@type": "Organization",
      name: "Well Streak AI",
      url: BASE_URL,
    },
  };
}

function buildFaqSchema(post: BlogPost) {
  if (post.faq.length === 0) {
    return null;
  }
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: post.faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

function buildBreadcrumbSchema(post: BlogPost) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: BASE_URL,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: `${BASE_URL}/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: `${BASE_URL}/blog/${post.slug}`,
      },
    ],
  };
}

function uniqueSlug(base: string, used: Set<string>) {
  let candidate = slugify(base);
  let suffix = 2;
  while (!candidate || used.has(candidate)) {
    candidate = `${slugify(base)}-${suffix}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
}

function buildDescriptorIndex() {
  const usedSlugs = new Set<string>();
  const descriptors: BlogDescriptor[] = [];
  const now = new Date();
  let index = 0;

  const pushDescriptor = (payload: Omit<BlogDescriptor, "id" | "date"> & { dateOffsetDays: number }) => {
    const date = new Date(now);
    date.setUTCDate(date.getUTCDate() - payload.dateOffsetDays);
    const descriptor: BlogDescriptor = {
      id: `syn-${String(index + 1).padStart(4, "0")}`,
      slug: payload.slug,
      title: payload.title,
      description: payload.description,
      date: date.toISOString(),
      author: payload.author,
      category: payload.category,
      primaryKeyword: payload.primaryKeyword,
      secondaryKeywords: payload.secondaryKeywords,
      clusterGroup: payload.clusterGroup,
      keywordLevel: payload.keywordLevel,
      publishStatus: payload.publishStatus,
      targetWordCount: payload.targetWordCount,
      seoTitle: trimTo(payload.seoTitle, 60),
      seoDescription: trimTo(payload.seoDescription, 155),
      canonicalUrl: payload.canonicalUrl,
      internalLinks: payload.internalLinks,
      externalReferences: payload.externalReferences,
      roiFocus: payload.roiFocus,
      audience: payload.audience,
      industry: payload.industry,
      geo: payload.geo,
    };
    descriptors.push(descriptor);
    index += 1;
  };

  PILLAR_TOPICS.forEach((topic, pillarIndex) => {
    const cluster = KEYWORD_CLUSTERS.find((entry) => entry.key === topic.cluster) ?? KEYWORD_CLUSTERS[0]!;
    const title = topic.title;
    const slug = uniqueSlug(slugify(title), usedSlugs);
    const secondaryKeywords = [
      ...cluster.secondaryTerms.slice(0, 3),
      "ai workforce platform",
      "digital workforce software",
    ];
    pushDescriptor({
      slug,
      title,
      description: `Pillar guide for ${topic.keyword}: architecture, KPI framework, implementation roadmap, and ROI strategy for ${topic.industry}.`,
      author: DEFAULT_AUTHOR,
      category: "Pillar Guide",
      primaryKeyword: topic.keyword,
      secondaryKeywords,
      clusterGroup: topic.cluster,
      keywordLevel: "core",
      publishStatus: "published",
      targetWordCount: 5200,
      seoTitle: buildSeoTitle(title, topic.keyword),
      seoDescription: buildSeoDescription(topic.keyword, "founders and operations leaders", topic.industry),
      canonicalUrl: `${BASE_URL}/blog/${slug}`,
      internalLinks: [...INTERNAL_AUTHORITY_LINKS],
      externalReferences: EXTERNAL_REFERENCES,
      roiFocus: "Pipeline influence + cost savings + resolution improvement",
      audience: "founders and operations leaders",
      industry: topic.industry,
      geo: "global",
      dateOffsetDays: pillarIndex,
    });
  });

  for (let i = 0; i < SYNTHETIC_TARGET_COUNTS.midTail; i += 1) {
    const cluster = pickByIndex(KEYWORD_CLUSTERS, i, 2);
    const primaryKeyword = pickByIndex(MID_TAIL_KEYWORDS, i, 1);
    const industry = pickByIndex(cluster.industries, i, 3);
    const geo = pickByIndex(GEO_MARKETS, i, 2);
    const audience = pickByIndex(cluster.personas, i, 4);
    const title = `${titleCase(primaryKeyword)} for ${titleCase(industry)} in ${geo} - Implementation Playbook`;
    const slug = uniqueSlug(slugify(`${primaryKeyword}-${industry}-${geo}-${i + 1}`), usedSlugs);
    pushDescriptor({
      slug,
      title,
      description: `${titleCase(primaryKeyword)} deployment model for ${industry} teams in ${geo}. Includes KPI map, ROI assumptions, and execution checklist.`,
      author: DEFAULT_AUTHOR,
      category: cluster.category,
      primaryKeyword,
      secondaryKeywords: [
        ...cluster.secondaryTerms.slice(0, 3),
        pickByIndex(MID_TAIL_KEYWORDS, i, 5),
        "ai workforce platform",
      ],
      clusterGroup: cluster.key,
      keywordLevel: "mid_tail",
      publishStatus: "published",
      targetWordCount: 2400,
      seoTitle: buildSeoTitle(title, primaryKeyword),
      seoDescription: buildSeoDescription(primaryKeyword, audience, industry),
      canonicalUrl: `${BASE_URL}/blog/${slug}`,
      internalLinks: [...INTERNAL_AUTHORITY_LINKS],
      externalReferences: EXTERNAL_REFERENCES,
      roiFocus: "Qualified conversion lift + operational savings",
      audience,
      industry,
      geo,
      dateOffsetDays: PILLAR_TOPICS.length + i,
    });
  }

  for (let i = 0; i < SYNTHETIC_TARGET_COUNTS.longTail; i += 1) {
    const cluster = pickByIndex(KEYWORD_CLUSTERS, i, 1);
    const template = pickByIndex(LONG_TAIL_TEMPLATES, i, 0);
    const industry = pickByIndex(INDUSTRY_VERTICALS, i, 2);
    const geo = pickByIndex(GEO_MARKETS, i, 6);
    const persona = pickByIndex(PERSONA_SET, i, 3);
    const role = pickByIndex(ROLE_SET, i, 4);
    const primaryKeyword = template
      .replace("{industry}", industry)
      .replace("{geo}", geo)
      .replace("{persona}", persona)
      .replace("{role}", role);
    const title = `${titleCase(primaryKeyword)} - Strategic Guide`;
    const slug = uniqueSlug(slugify(`${primaryKeyword}-${cluster.key}-${i + 1}`), usedSlugs);
    pushDescriptor({
      slug,
      title,
      description: `Long-tail guide for ${primaryKeyword}. Built for ${persona} with practical deployment, financial reasoning, and KPI strategy.`,
      author: DEFAULT_AUTHOR,
      category: cluster.category,
      primaryKeyword: primaryKeyword.toLowerCase(),
      secondaryKeywords: [
        ...cluster.secondaryTerms.slice(0, 2),
        pickByIndex(cluster.coreTerms, i, 1),
        "hire ai staff",
        "ai workforce software",
      ],
      clusterGroup: cluster.key,
      keywordLevel: "long_tail",
      publishStatus: "published",
      targetWordCount: 1700,
      seoTitle: buildSeoTitle(title, primaryKeyword),
      seoDescription: buildSeoDescription(primaryKeyword, persona, industry),
      canonicalUrl: `${BASE_URL}/blog/${slug}`,
      internalLinks: [...INTERNAL_AUTHORITY_LINKS],
      externalReferences: EXTERNAL_REFERENCES,
      roiFocus: "Fast payback and measurable process efficiency",
      audience: persona,
      industry,
      geo,
      dateOffsetDays: PILLAR_TOPICS.length + SYNTHETIC_TARGET_COUNTS.midTail + i,
    });
  }

  return descriptors.sort((a, b) => (a.date < b.date ? 1 : -1));
}

const SYNTHETIC_DESCRIPTORS = buildDescriptorIndex();
const SYNTHETIC_DESCRIPTOR_MAP = new Map(SYNTHETIC_DESCRIPTORS.map((item) => [item.slug, item]));

function readFileSafe(filePath: string) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return "";
  }
}

function getMarkdownFileSlugs() {
  if (!fs.existsSync(BLOG_DIR)) {
    return [] as string[];
  }
  return fs
    .readdirSync(BLOG_DIR)
    .filter((entry) => entry.endsWith(".md"))
    .map((entry) => entry.replace(/\.md$/, ""));
}

function getRelatedArticlesForDescriptor(slug: string, clusterGroup: BlogClusterGroup, keywordLevel: BlogKeywordLevel) {
  return SYNTHETIC_DESCRIPTORS
    .filter((item) => item.slug !== slug && item.clusterGroup === clusterGroup && item.keywordLevel === keywordLevel)
    .slice(0, 5)
    .map((item) => ({ slug: item.slug, title: item.title }));
}

function toSummaryFromDescriptor(descriptor: BlogDescriptor): BlogPostSummary {
  const wordCount = descriptor.targetWordCount;
  const seoScore = computeSeoScore({
    keywordLevel: descriptor.keywordLevel,
    wordCount,
    keywordCount: descriptor.secondaryKeywords.length + 1,
    internalLinkCount: descriptor.internalLinks.length,
    hasFaq: true,
    hasTable: true,
  });
  return {
    slug: descriptor.slug,
    title: descriptor.title,
    description: descriptor.description,
    date: descriptor.date,
    author: descriptor.author,
    keywords: [descriptor.primaryKeyword, ...descriptor.secondaryKeywords],
    readingMinutes: estimateReadingMinutesByWords(wordCount),
    wordCount,
    category: descriptor.category,
    primaryKeyword: descriptor.primaryKeyword,
    secondaryKeywords: descriptor.secondaryKeywords,
    seoScore,
    publishStatus: descriptor.publishStatus,
    clusterGroup: descriptor.clusterGroup,
    keywordLevel: descriptor.keywordLevel,
    seoTitle: descriptor.seoTitle,
    seoDescription: descriptor.seoDescription,
    canonicalUrl: descriptor.canonicalUrl,
    internalLinks: descriptor.internalLinks,
    externalReferences: descriptor.externalReferences,
  };
}

function buildSyntheticPost(descriptor: BlogDescriptor): BlogPost {
  const related = getRelatedArticlesForDescriptor(descriptor.slug, descriptor.clusterGroup, descriptor.keywordLevel);
  const content = buildSyntheticMarkdown(descriptor, related);
  const wordCount = countWords(content);
  const faq = buildFaqSet(descriptor);
  const summary = toSummaryFromDescriptor({
    ...descriptor,
    targetWordCount: wordCount,
  });
  const post: BlogPost = {
    ...summary,
    content,
    html: markdownToHtml(content),
    faq,
    schemas: {
      article: {} as Record<string, unknown>,
      faq: null,
      breadcrumb: {} as Record<string, unknown>,
    },
    relatedArticles: related,
  };
  post.schemas = {
    article: buildArticleSchema(post),
    faq: buildFaqSchema(post),
    breadcrumb: buildBreadcrumbSchema(post),
  };
  return post;
}

function parseFrontmatterKeywords(raw: string | undefined) {
  if (!raw) {
    return [] as string[];
  }
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function buildMarkdownFilePost(slug: string): BlogPost | null {
  const filePath = path.join(BLOG_DIR, `${slug}.md`);
  const raw = readFileSafe(filePath);
  if (!raw) {
    return null;
  }

  const { frontmatter, markdown } = parseFrontmatter(raw);
  const keywords = parseFrontmatterKeywords(frontmatter.keywords);
  const secondary = parseFrontmatterKeywords(frontmatter.secondary_keywords);
  const primaryKeyword = frontmatter.primary_keyword ?? keywords[0] ?? slug.replace(/-/g, " ");
  const wordCount = countWords(markdown);
  const readingMinutes = estimateReadingMinutesByWords(wordCount);
  const clusterGroup = frontmatter.cluster_group ?? "cluster_ai_for_smes";
  const keywordLevel = frontmatter.keyword_level ?? "mid_tail";
  const publishStatus = frontmatter.publish_status ?? "published";
  const faq = parseFaq(frontmatter.faq);
  const title = frontmatter.title ?? titleCase(slug.replace(/-/g, " "));
  const description = frontmatter.description ?? "Well Streak AI organic growth article.";
  const seoTitle = buildSeoTitle(title, primaryKeyword);
  const seoDescription = buildSeoDescription(primaryKeyword, "business operators", frontmatter.category ?? "automation");
  const seoScore = computeSeoScore({
    keywordLevel,
    wordCount,
    keywordCount: keywords.length,
    internalLinkCount: INTERNAL_AUTHORITY_LINKS.length,
    hasFaq: faq.length > 0,
    hasTable: markdown.includes("| --- |"),
  });

  const post: BlogPost = {
    slug,
    title,
    description,
    date: frontmatter.date ?? new Date().toISOString(),
    author: frontmatter.author ?? DEFAULT_AUTHOR,
    keywords: keywords.length > 0 ? keywords : [primaryKeyword, ...secondary],
    readingMinutes,
    wordCount,
    category: frontmatter.category ?? "AI Workforce",
    primaryKeyword,
    secondaryKeywords: secondary,
    seoScore,
    publishStatus,
    clusterGroup,
    keywordLevel,
    seoTitle,
    seoDescription,
    canonicalUrl: `${BASE_URL}/blog/${slug}`,
    internalLinks: [...INTERNAL_AUTHORITY_LINKS],
    externalReferences: EXTERNAL_REFERENCES,
    content: markdown,
    html: markdownToHtml(markdown),
    faq,
    schemas: {
      article: {} as Record<string, unknown>,
      faq: null,
      breadcrumb: {} as Record<string, unknown>,
    },
    relatedArticles: getRelatedArticlesForDescriptor(slug, clusterGroup, keywordLevel),
  };
  post.schemas = {
    article: buildArticleSchema(post),
    faq: buildFaqSchema(post),
    breadcrumb: buildBreadcrumbSchema(post),
  };
  return post;
}

export function getBlogSlugs() {
  const all = new Set<string>([...getMarkdownFileSlugs(), ...SYNTHETIC_DESCRIPTORS.map((item) => item.slug)]);
  return Array.from(all).sort();
}

export function getBlogPost(slug: string): BlogPost | null {
  if (SYNTHETIC_DESCRIPTOR_MAP.has(slug)) {
    return buildSyntheticPost(SYNTHETIC_DESCRIPTOR_MAP.get(slug)!);
  }
  return buildMarkdownFilePost(slug);
}

export function getAllBlogPosts() {
  const markdownPosts = getMarkdownFileSlugs()
    .map((slug) => buildMarkdownFilePost(slug))
    .filter((post): post is BlogPost => Boolean(post))
    .map((post) => {
      const {
        content: _content,
        html: _html,
        faq: _faq,
        schemas: _schemas,
        relatedArticles: _relatedArticles,
        ...summary
      } = post;
      return summary;
    });

  const syntheticSummaries = SYNTHETIC_DESCRIPTORS.map((descriptor) => toSummaryFromDescriptor(descriptor));
  return [...markdownPosts, ...syntheticSummaries].sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPostsByCluster(clusterGroup: BlogClusterGroup) {
  return getAllBlogPosts().filter((post) => post.clusterGroup === clusterGroup);
}

export function getClusterCoverage() {
  return BLOG_CLUSTER_GROUPS.map((clusterGroup) => {
    const posts = getPostsByCluster(clusterGroup);
    return {
      clusterGroup,
      label: clusterLabel(clusterGroup),
      articleCount: posts.length,
    };
  });
}

export function getProgrammaticTopicQueue(input: ProgrammaticQueueInput): ProgrammaticQueueItem[] {
  const count = clamp(input.count, 1, 1200);
  const filtered = SYNTHETIC_DESCRIPTORS.filter((item) => {
    if (input.clusterGroup && item.clusterGroup !== input.clusterGroup) {
      return false;
    }
    if (input.keywordLevel && item.keywordLevel !== input.keywordLevel) {
      return false;
    }
    return true;
  }).slice(0, count);

  return filtered.map((item) => {
    const summary = toSummaryFromDescriptor(item);
    return {
      title: summary.title,
      slug: summary.slug,
      category: summary.category,
      primaryKeyword: summary.primaryKeyword,
      secondaryKeywords: summary.secondaryKeywords,
      wordCount: summary.wordCount,
      seoScore: summary.seoScore,
      publishStatus: summary.publishStatus,
      clusterGroup: summary.clusterGroup,
      keywordLevel: summary.keywordLevel,
      seoTitle: summary.seoTitle,
      seoDescription: summary.seoDescription,
    };
  });
}

export function getBlogPerformanceSnapshot(): BlogPerformanceSnapshot {
  const posts = getAllBlogPosts();
  const clusterPerformance: BlogClusterPerformance[] = BLOG_CLUSTER_GROUPS.map((clusterGroup) => {
    const scoped = posts.filter((item) => item.clusterGroup === clusterGroup);
    const avgSeoScore =
      scoped.length === 0 ? 0 : Math.round(scoped.reduce((sum, item) => sum + item.seoScore, 0) / scoped.length);
    const estimatedTrafficIndex = Math.round(scoped.length * (avgSeoScore / 10));
    const priority: "high" | "medium" | "low" =
      estimatedTrafficIndex >= 900 ? "high" : estimatedTrafficIndex >= 450 ? "medium" : "low";
    return {
      clusterGroup,
      label: clusterLabel(clusterGroup),
      articleCount: scoped.length,
      avgSeoScore,
      estimatedTrafficIndex,
      priority,
    };
  });

  const topPages = posts
    .slice()
    .sort((a, b) => {
      if (a.seoScore === b.seoScore) {
        return a.wordCount < b.wordCount ? 1 : -1;
      }
      return a.seoScore < b.seoScore ? 1 : -1;
    })
    .slice(0, 12)
    .map((item) => ({
      slug: item.slug,
      title: item.title,
      seoScore: item.seoScore,
      keywordLevel: item.keywordLevel,
    }));

  const refreshQueue = posts
    .filter((item) => item.seoScore <= 78 || item.keywordLevel === "long_tail")
    .slice(0, 20)
    .map((item) => ({
      slug: item.slug,
      title: item.title,
      reason: item.seoScore <= 78 ? "Boost semantic depth and internal links" : "Refresh stats and add updated CTA variants",
    }));

  return {
    totalArticles: posts.length,
    estimatedMonthlyOrganicVisits: Math.round(posts.length * 38),
    clusterPerformance: clusterPerformance.sort((a, b) => (a.estimatedTrafficIndex < b.estimatedTrafficIndex ? 1 : -1)),
    topPages,
    refreshQueue,
  };
}
