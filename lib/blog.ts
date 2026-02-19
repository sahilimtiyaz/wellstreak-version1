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

type SyntheticTopic = {
  key: string;
  title: string;
  focus: string;
  audience: string;
  outcome: string;
  channel: string;
};

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

const SYNTHETIC_BLOG_COUNT = 110;

const SYNTHETIC_TOPICS: SyntheticTopic[] = [
  {
    key: "ai-workforce-sales-velocity",
    title: "AI Sales Velocity System",
    focus: "lead qualification and objection handling",
    audience: "sales and growth leaders",
    outcome: "faster pipeline progression and cleaner close forecasting",
    channel: "webchat and WhatsApp",
  },
  {
    key: "ai-support-ops-stability",
    title: "AI Support Operations Stability",
    focus: "response consistency and escalation reliability",
    audience: "support managers and operations teams",
    outcome: "lower first-response delays and reduced backlog risk",
    channel: "webchat and Instagram",
  },
  {
    key: "ai-hr-screening-at-scale",
    title: "AI HR Screening at Scale",
    focus: "candidate intake structure and policy-safe screening",
    audience: "founders and recruiting leads",
    outcome: "higher screening throughput with consistent criteria",
    channel: "webchat and email follow-up",
  },
  {
    key: "ai-workforce-finance-governance",
    title: "AI Workforce Financial Governance",
    focus: "automation ROI measurement and cost controls",
    audience: "finance-aware operators",
    outcome: "predictable spend with measurable automation return",
    channel: "dashboard analytics and billing",
  },
  {
    key: "ai-channel-routing-blueprint",
    title: "AI Channel Routing Blueprint",
    focus: "role-to-channel mapping and routing quality",
    audience: "revops and implementation teams",
    outcome: "fewer handoff errors and higher conversion continuity",
    channel: "WhatsApp, Instagram, Facebook, and webchat",
  },
  {
    key: "ai-workforce-compliance-readiness",
    title: "AI Workforce Compliance Readiness",
    focus: "security, policy control, and audit visibility",
    audience: "compliance and admin owners",
    outcome: "safer deployment posture for regulated workflows",
    channel: "platform-wide governance",
  },
  {
    key: "ai-onboarding-conversion-engine",
    title: "AI Onboarding Conversion Engine",
    focus: "new-lead onboarding orchestration",
    audience: "agencies and service businesses",
    outcome: "higher first-week conversion confidence",
    channel: "website and social inbound",
  },
  {
    key: "ai-objection-recovery-framework",
    title: "AI Objection Recovery Framework",
    focus: "intent-aware rebuttal and decision support",
    audience: "founders and sales coaches",
    outcome: "improved close-rate durability under pricing pushback",
    channel: "chat and DM funnels",
  },
  {
    key: "ai-retention-support-engine",
    title: "AI Retention Support Engine",
    focus: "ticket triage and churn-risk prevention",
    audience: "customer success teams",
    outcome: "reduced churn pressure and stronger issue resolution rhythm",
    channel: "support queues and messaging channels",
  },
  {
    key: "ai-growth-automation-stack",
    title: "AI Growth Automation Stack",
    focus: "cross-functional automation sequencing",
    audience: "multi-team operators",
    outcome: "aligned sales-support-HR execution at scale",
    channel: "multi-channel orchestration",
  },
];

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

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function buildSyntheticMarkdown(topic: SyntheticTopic, index: number, batch: number) {
  return [
    "## Executive Summary",
    `This Well Streak blueprint focuses on ${topic.focus} for ${topic.audience}. The strategy is designed for teams that need production-level automation rather than one-off chatbot flows. The target result is ${topic.outcome} with a governance model that remains simple for operators to maintain.`,
    "",
    "## The Core Operating Problem",
    `Most teams fail when automation is deployed as a single assistant for every use case. In this blueprint, we split responsibilities by role, standardize training inputs, and route traffic by intent. This creates a stronger quality floor in ${topic.channel} where conversation consistency matters most.`,
    "",
    "## Role Design Framework",
    "Define one role per measurable objective. Sales employees qualify and progress leads. Support employees resolve and escalate. HR employees screen and structure candidate context. When each role has a bounded mission, analytics become meaningful and managers can improve outcomes quickly.",
    "",
    "### Prompt and Knowledge Control",
    `Create a strict knowledge stack for the role: company context, offers, policies, objections, and escalation boundaries. Add manager coaching loops after launch so each employee improves with approved operational instruction. This minimizes drift and strengthens trust in automation performance.`,
    "",
    "### Channel Mapping Plan",
    `Map the role to channel priority. For this pattern, the primary execution path is ${topic.channel}. Keep channel behavior rules explicit so conversation style, escalation timing, and qualification checkpoints remain stable under volume spikes.`,
    "",
    "## 30-60-90 Execution Plan",
    "- Day 1-30: deploy baseline role prompts, FAQs, and escalation rules",
    "- Day 31-60: monitor conversion and response quality, refine objection handling",
    "- Day 61-90: optimize staffing mix between AI and human escalation paths",
    "",
    "## KPI Stack for Leadership Reviews",
    "Track first-response time, qualified lead rate, close progression velocity, support resolution confidence, and channel-specific conversion efficiency. Tie these KPIs to revenue and staffing models so AI workforce improvements are visible in business terms.",
    "",
    "## Risk and Compliance Notes",
    "Apply role-based permissions, audit logging, and policy-safe response boundaries. For sensitive workflows, require human approval or escalation checkpoints before final actions. This protects user trust and reduces operational exposure.",
    "",
    "## Internal Expansion Paths",
    "After baseline performance stabilizes, expand into additional roles, add deeper training content, and formalize monthly quality reviews. This is how teams move from tactical automation to durable AI workforce infrastructure.",
    "",
    "## Related Well Streak Resources",
    "- [Well Streak Pricing](/pricing)",
    "- [About Well Streak](/about)",
    "- [AI Workforce Guide for SMBs](/blog/ai-workforce-guide-for-smbs)",
    "- [AI Workforce ROI Calculator](/blog/ai-workforce-roi-calculator)",
    "",
    "## Final Recommendation",
    `For teams in batch ${batch}, this playbook should be treated as a working operations document, not a one-time setup checklist. When role scope, training quality, and analytics loops are continuously managed, ${topic.title.toLowerCase()} becomes a repeatable growth asset rather than a fragile experiment. Blueprint reference: ${index}.`,
  ].join("\n");
}

function buildSyntheticPost(index: number): BlogPost {
  const topic = SYNTHETIC_TOPICS[(index - 1) % SYNTHETIC_TOPICS.length];
  const batch = Math.floor((index - 1) / SYNTHETIC_TOPICS.length) + 1;
  const slug = `${slugify(topic.key)}-blueprint-${String(batch).padStart(2, "0")}`;
  const title = `${topic.title} Blueprint ${batch}`;
  const date = new Date(Date.UTC(2026, 1, 18));
  date.setUTCDate(date.getUTCDate() - (index - 1));

  const description = `A production-oriented Well Streak playbook for ${topic.focus}, designed for ${topic.audience} seeking ${topic.outcome}.`;
  const keywords = [
    "AI workforce",
    "business automation",
    "AI employees",
    "SaaS automation",
    "Well Streak",
    topic.focus,
    topic.channel,
  ];

  const content = buildSyntheticMarkdown(topic, index, batch);
  const faq = [
    {
      question: `How does ${title} improve execution quality?`,
      answer:
        "It separates role responsibilities, enforces structured training, and ties workflow behavior to measurable KPIs instead of generic responses.",
    },
    {
      question: "Can this approach work for small teams?",
      answer:
        "Yes. The framework is specifically designed for SMB operators who need enterprise-level control without complex implementation overhead.",
    },
    {
      question: "What should be reviewed every month?",
      answer:
        "Review conversion trends, response quality, escalation rates, and channel performance, then refine prompts and training guidance from manager feedback.",
    },
  ];

  return {
    slug,
    title,
    description,
    date: date.toISOString(),
    author: "Well Streak Editorial",
    keywords,
    content,
    html: markdownToHtml(content),
    faq,
    readingMinutes: estimateReadingMinutes(content),
  };
}

const syntheticPostsCache: BlogPost[] = Array.from({ length: SYNTHETIC_BLOG_COUNT }, (_, idx) =>
  buildSyntheticPost(idx + 1),
);

const syntheticPostMap = new Map(syntheticPostsCache.map((post) => [post.slug, post]));

function getFileSlugs() {
  if (!fs.existsSync(BLOG_DIR)) {
    return [] as string[];
  }
  return fs
    .readdirSync(BLOG_DIR)
    .filter((entry) => entry.endsWith(".md"))
    .map((entry) => entry.replace(/\.md$/, ""));
}

export function getBlogSlugs() {
  const combined = new Set<string>([...getFileSlugs(), ...syntheticPostsCache.map((post) => post.slug)]);
  return Array.from(combined).sort();
}

export function getBlogPost(slug: string): BlogPost | null {
  const synthetic = syntheticPostMap.get(slug);
  if (synthetic) {
    return synthetic;
  }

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
    description: frontmatter.description || "Well Streak AI workforce article.",
    date: frontmatter.date || new Date().toISOString(),
    author: frontmatter.author || "Well Streak Editorial",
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


