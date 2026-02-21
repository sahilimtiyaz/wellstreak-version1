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
  primaryKeyword: string;
  secondaryKeyword: string;
  industry: string;
  persona: string;
  role: string;
  focus: string;
  audience: string;
  pain: string;
  systemBlock: string;
  outcome: string;
  kpi: string;
  channelStack: string;
};

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

const SYNTHETIC_BLOG_COUNT = 560;

const PRIMARY_KEYWORDS = [
  "ai workforce for small business",
  "ai employees for sales and support",
  "business automation platform",
  "smb ai automation strategy",
  "ai sales employee system",
  "ai support employee framework",
  "ai hr automation workflow",
  "whatsapp ai automation for business",
  "instagram dm automation for business",
  "facebook messenger automation for leads",
  "website ai chat for lead conversion",
  "how to train ai employees",
  "ai employee onboarding process",
  "ai automation for agencies",
  "ai automation for ecommerce brands",
  "ai automation for coaching business",
  "ai automation for service business",
  "ai automation for startups",
  "ai automation for healthcare clinics",
  "ai automation for education institutes",
  "best ai workforce software",
  "structured ai chatbot alternative",
  "role based ai assistant platform",
  "ai lead qualification automation",
  "ai objection handling for sales",
  "ai support ticket triage",
  "ai candidate screening automation",
  "enterprise ai integration playbook",
  "ai workforce analytics dashboard",
  "ai automation roi for smb",
  "ai response time improvement",
  "multi channel ai routing",
  "ai workforce compliance checklist",
  "secure ai automation platform",
  "ai customer retention automation",
  "ai conversion rate optimization",
  "ai workflow automation for operations",
  "ai automation for revenue teams",
  "ai automation for founders",
  "ai automation implementation guide",
];

const SECONDARY_KEYWORDS = [
  "lead response automation",
  "24x7 customer support automation",
  "ai customer engagement",
  "sales pipeline automation",
  "marketing and sales automation",
  "crm aligned automation",
  "automation governance model",
  "chat automation strategy",
  "conversion workflow optimization",
  "workflow orchestration",
  "human in the loop automation",
  "prompt engineering for business",
  "knowledge base automation",
  "business process automation with ai",
];

const INDUSTRIES = [
  "agencies",
  "ecommerce",
  "coaching",
  "service businesses",
  "startups",
  "healthcare and wellness",
  "education",
  "real estate",
  "d2c brands",
  "consulting firms",
  "b2b saas",
  "professional services",
];

const PERSONAS = [
  "founders",
  "operations managers",
  "sales heads",
  "marketing leads",
  "customer success managers",
  "revenue operations teams",
];

const ROLE_BLOCKS = [
  "Sales AI",
  "Support AI",
  "HR AI",
  "Full AI Team",
];

const FOCUS_AREAS = [
  "lead qualification and follow up speed",
  "objection handling and conversion consistency",
  "first response time reduction",
  "customer issue triage and escalation quality",
  "candidate intake and screening consistency",
  "channel routing and role assignment accuracy",
  "knowledge base quality and policy-safe responses",
  "analytics visibility and weekly optimization loops",
];

const SYSTEM_BLOCKS = [
  "onboarding architecture",
  "training architecture",
  "integration architecture",
  "governance architecture",
  "reporting architecture",
  "billing and trial lifecycle architecture",
];

const PAIN_POINTS = [
  "slow lead response and missed opportunities",
  "high staffing costs for round-the-clock support",
  "generic chatbot answers with weak business context",
  "inconsistent cross-channel customer experiences",
  "manual handoffs that break conversion momentum",
  "limited visibility into response quality and ROI",
];

const OUTCOME_LINES = [
  "higher lead conversion with faster follow-up",
  "better support throughput with lower backlog pressure",
  "stronger hiring pipeline quality with less manual effort",
  "cleaner cross-team coordination with role-based AI operations",
  "predictable automation ROI with measurable weekly improvement",
];

const KPI_LINES = [
  "first response time under two minutes",
  "qualified lead rate and call-booked rate",
  "ticket resolution confidence and escalation compliance",
  "channel-wise conversion and drop-off points",
  "automation cost to revenue impact ratio",
  "weekly training update velocity and quality score",
];

const CHANNEL_STACKS = [
  "website chat plus WhatsApp",
  "Instagram DM plus Facebook Messenger",
  "website chat plus Instagram DM",
  "WhatsApp plus Facebook Messenger",
  "website chat plus Telegram",
  "all channels with role-based routing",
];

const TITLE_PATTERNS = [
  "Complete Guide",
  "Practical Blueprint",
  "Implementation Playbook",
  "Step-by-Step Framework",
  "Advanced Strategy",
  "Growth System",
  "Execution Model",
  "Operational Handbook",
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

function pickByIndex<T>(values: T[], index: number, offset = 0): T {
  return values[(index + offset) % values.length] as T;
}

function titleCase(input: string) {
  return input
    .split(" ")
    .map((part) => (part ? `${part.slice(0, 1).toUpperCase()}${part.slice(1)}` : part))
    .join(" ");
}

function buildSyntheticTopic(index: number): SyntheticTopic {
  const seed = index - 1;
  const primaryKeyword = pickByIndex(PRIMARY_KEYWORDS, seed, 0);
  const secondaryKeyword = pickByIndex(SECONDARY_KEYWORDS, seed, 3);
  const industry = pickByIndex(INDUSTRIES, seed, 5);
  const persona = pickByIndex(PERSONAS, seed, 2);
  const role = pickByIndex(ROLE_BLOCKS, seed, 7);
  const focus = pickByIndex(FOCUS_AREAS, seed, 11);
  const systemBlock = pickByIndex(SYSTEM_BLOCKS, seed, 13);
  const pain = pickByIndex(PAIN_POINTS, seed, 17);
  const outcome = pickByIndex(OUTCOME_LINES, seed, 19);
  const kpi = pickByIndex(KPI_LINES, seed, 23);
  const channelStack = pickByIndex(CHANNEL_STACKS, seed, 29);
  const titlePattern = pickByIndex(TITLE_PATTERNS, seed, 31);
  const keywordTitle = titleCase(primaryKeyword);

  return {
    key: `${slugify(primaryKeyword)}-${slugify(industry)}-${String(index).padStart(4, "0")}`.slice(0, 88),
    title: `${titlePattern}: ${keywordTitle} for ${titleCase(industry)} (${role})`,
    primaryKeyword,
    secondaryKeyword,
    industry,
    persona,
    role,
    focus,
    audience: `${persona} in ${industry}`,
    pain,
    systemBlock,
    outcome,
    kpi,
    channelStack,
  };
}

function buildSyntheticMarkdown(topic: SyntheticTopic, index: number) {
  return [
    "## Executive Summary",
    `This article explains how to build ${topic.primaryKeyword} with Well Streak AI for ${topic.audience}. The focus is ${topic.focus}, and the practical goal is ${topic.outcome}.`,
    "",
    `If your current process still depends on manual follow-up and disconnected tools, this guide gives a clear operating model using ${topic.role}, structured prompts, and ${topic.channelStack}.`,
    "",
    "## Why This Matters for High-Intent Search Traffic",
    `Teams searching for "${topic.primaryKeyword}" and "${topic.secondaryKeyword}" are usually ready to implement, not just research. That means content must deliver implementation depth, measurable checkpoints, and role-level workflow clarity.`,
    "",
    "### The Real Problem Behind Low Conversion",
    `In ${topic.industry}, many teams face ${topic.pain}. Generic bots fail because they are not role-based, not context-rich, and not tied to measurable business outcomes. A structured AI employee model is required when buyer expectations are high.`,
    "",
    "## Well Streak AI Architecture for This Use Case",
    `Use ${topic.role} as the execution layer and design around ${topic.systemBlock}. The role should have strict identity, clear tone controls, escalation boundaries, and a channel-specific behavior policy.`,
    "",
    "### 1) Role Definition Layer",
    `Define one objective per AI employee. Sales AI qualifies and progresses demand. Support AI resolves recurring issues and routes edge cases. HR AI screens candidates against explicit criteria. This role isolation is what creates reliability at scale.`,
    "",
    "### 2) Training and Knowledge Layer",
    `Build a training profile using company description, service catalog, pricing logic, FAQs, objection responses, and compliance rules. Add manager instruction in plain language so behavior improves each week without losing governance.`,
    "",
    "### 3) Channel and Routing Layer",
    `Map the role to ${topic.channelStack}. Route by intent, urgency, and lifecycle stage. Maintain separate routing policies for lead qualification, support resolution, and escalation to human team members.`,
    "",
    "## Step-by-Step Rollout Plan",
    "- Step 1: Define role objective, success metric, and escalation boundaries.",
    "- Step 2: Build training profile with company data and top objections.",
    "- Step 3: Add channel behavior rules for each active platform.",
    "- Step 4: Run test conversations for normal and edge scenarios.",
    "- Step 5: Track response quality and conversion behavior for 7 days.",
    "- Step 6: Refine prompts and FAQs from live conversation insights.",
    "- Step 7: Publish weekly optimization updates tied to revenue outcomes.",
    "",
    "## KPI Stack That Actually Improves Performance",
    `At minimum, monitor ${topic.kpi}. Add qualified lead rate, escalation quality, channel-wise conversion, and manager review frequency. Without KPI reviews, automation quality decays even if volume grows.`,
    "",
    "## Risk Controls and Governance Checklist",
    "- Keep role boundaries strict to avoid mixed responses.",
    "- Require escalation for policy, pricing exception, or legal-sensitive decisions.",
    "- Use audit logs for prompt and workflow updates.",
    "- Enforce company-scoped data access and no cross-tenant leakage.",
    "- Validate integrations, webhook signatures, and permission scopes monthly.",
    "",
    "## Common Implementation Mistakes to Avoid",
    `The most frequent failure pattern is launching automation without training depth. Another common mistake is tracking vanity metrics but ignoring conversion quality. A third issue is deploying one generic assistant instead of role-based employees.`,
    "",
    "## Internal Resources for Deeper Execution",
    "- [Well Streak Pricing](/pricing)",
    "- [About Well Streak](/about)",
    "- [AI Workforce Guide for SMBs](/blog/ai-workforce-guide-for-smbs)",
    "- [AI Workforce ROI Calculator](/blog/ai-workforce-roi-calculator)",
    "- [Support Automation for Service Businesses](/blog/support-automation-for-service-businesses)",
    "",
    "## Final Recommendation",
    `Treat this guide as an execution framework, not a one-time checklist. If you operate ${topic.primaryKeyword} with role discipline, training depth, and KPI reviews, your team can move from reactive support to measurable AI-led growth. Article reference: ${index}.`,
  ].join("\n");
}

function buildSyntheticPost(index: number): BlogPost {
  const topic = buildSyntheticTopic(index);
  const slug = topic.key;
  const title = topic.title;
  const date = new Date(Date.UTC(2026, 1, 18));
  date.setUTCDate(date.getUTCDate() - (index - 1));

  const description = `SEO playbook for ${topic.primaryKeyword}: practical implementation steps for ${topic.audience} using role-based AI employees and ${topic.channelStack}.`;
  const keywords = [
    topic.primaryKeyword,
    topic.secondaryKeyword,
    "well streak ai",
    "ai workforce",
    "ai employees",
    "business automation",
    "saas automation",
    `${topic.industry} automation`,
    `${topic.role.toLowerCase()} setup`,
    topic.channelStack,
    topic.focus,
    topic.outcome,
  ];

  const content = buildSyntheticMarkdown(topic, index);
  const faq = [
    {
      question: `How does ${topic.primaryKeyword} improve growth results?`,
      answer:
        "It aligns response speed, qualification quality, and escalation logic with measurable business objectives instead of generic bot responses.",
    },
    {
      question: `Can ${topic.role} work for small and medium teams?`,
      answer:
        "Yes. The framework is designed for SMB operators who need enterprise-level control without enterprise implementation complexity.",
    },
    {
      question: "What should teams review weekly after go-live?",
      answer:
        "Review response quality, conversion rate, escalation behavior, and channel performance, then update training and prompts from manager feedback.",
    },
    {
      question: "Why does role-based AI perform better than one generic bot?",
      answer:
        "Role-based architecture enforces clear objectives, cleaner prompts, and more reliable outcomes across sales, support, and HR workflows.",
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


