import crypto from "node:crypto";
import {
  CHANNELS,
  COMPETITORS,
  INDUSTRIES,
  INTEGRATIONS,
  PROBLEMS,
  TASKS,
  type ChannelProfile,
  type CompetitorProfile,
  type IndustryProfile,
  type IntegrationProfile,
  type ProblemProfile,
  type TaskProfile,
} from "@/lib/seo-datasets";

export type SeoLandingKind =
  | "industry"
  | "task"
  | "channel"
  | "competitor"
  | "problem"
  | "integration"
  | "industry_task"
  | "industry_lead"
  | "industry_support"
  | "role_industry"
  | "tool_industry"
  | "process"
  | "channel_task"
  | "integration_task"
  | "competitor_industry"
  | "problem_industry"
  | "integration_industry";

export type SeoFaq = {
  question: string;
  answer: string;
};

export type SeoLandingPage = {
  slug: string;
  kind: SeoLandingKind;
  keyword: string;
  title: string;
  metaTitle: string;
  metaDescription: string;
  h1: string;
  intro: string;
  workflowHeading: string;
  workflowBody: string;
  benefitsHeading: string;
  benefits: string[];
  exampleHeading: string;
  exampleCustomerMessage: string;
  exampleAiResponse: string;
  faq: SeoFaq[];
  relatedSlugs: string[];
  toolSlugs: string[];
  ctaTitle: string;
  ctaCopy: string;
  articleTypeLabel: string;
};

export type SeoToolPage = {
  slug: string;
  title: string;
  description: string;
  shortLabel: string;
  promptLabel: string;
  placeholder: string;
  generator: (input: string) => string;
};

const BASE_URL = "https://wellstreakai.com";

const TOOL_PAGES: SeoToolPage[] = [
  {
    slug: "ai-sales-script-generator",
    title: "AI Sales Script Generator",
    description: "Generate concise sales openers, qualification prompts, and closing language for inbound leads.",
    shortLabel: "Sales Script",
    promptLabel: "Describe your offer, audience, and goal",
    placeholder: "Example: SaaS for recruitment agencies, demo booking, decision maker is founder",
    generator: (input) =>
      `Opening: Thanks for reaching out. We help ${input || "growth-stage teams"} reduce response delays and move faster on qualified opportunities.\n\nQualification: What outcome are you trying to improve first?\n\nCloser: If useful, I can show you how teams usually deploy this in one workflow before we discuss next steps.`,
  },
  {
    slug: "ai-dm-reply-generator",
    title: "AI DM Reply Generator",
    description: "Create Instagram, WhatsApp, and social DM replies that sound direct, helpful, and conversion-oriented.",
    shortLabel: "DM Reply",
    promptLabel: "Paste the incoming DM or describe the context",
    placeholder: "Example: Prospect asked for pricing on Instagram for a real estate lead system",
    generator: (input) =>
      `Reply: Thanks for the message. ${input || "I can help with that."} The fastest next step is to confirm what you want to automate first, then I can share the most relevant option.`,
  },
  {
    slug: "ai-whatsapp-reply-generator",
    title: "AI WhatsApp Reply Generator",
    description: "Generate concise WhatsApp replies for leads, support conversations, and follow-up scenarios.",
    shortLabel: "WhatsApp Reply",
    promptLabel: "Paste the incoming WhatsApp message or describe the scenario",
    placeholder: "Example: Customer asked for pricing and wants a quick answer on WhatsApp",
    generator: (input) =>
      `WhatsApp reply: Thanks for reaching out on WhatsApp. ${input || "I can help with that."} The quickest next step is to confirm exactly what you need so I can share the right option without delay.`,
  },
  {
    slug: "ai-customer-support-reply-generator",
    title: "AI Customer Support Reply Generator",
    description: "Generate calm, structured support replies that acknowledge the issue and move toward resolution.",
    shortLabel: "Support Reply",
    promptLabel: "Describe the customer issue",
    placeholder: "Example: Customer says the order has not arrived and is frustrated",
    generator: (input) =>
      `Reply: I understand the issue. ${input || "I will help you check this quickly."} Please share the order or ticket reference so the next resolution step can be confirmed without delay.`,
  },
  {
    slug: "ai-follow-up-message-generator",
    title: "AI Follow-Up Message Generator",
    description: "Write follow-up messages for leads, demos, unpaid invoices, and inactive prospects.",
    shortLabel: "Follow-Up",
    promptLabel: "What are you following up on?",
    placeholder: "Example: Lead viewed pricing but did not reply after demo",
    generator: (input) =>
      `Follow-up: Just checking in on ${input || "the earlier conversation"}. If timing is the issue, I can keep this short and share the one option most teams choose when they want a faster rollout.`,
  },
  {
    slug: "ai-objection-handler",
    title: "AI Objection Handler",
    description: "Generate responses for pricing, timing, trust, and implementation objections in sales conversations.",
    shortLabel: "Objection Handler",
    promptLabel: "Paste the objection",
    placeholder: "Example: This looks good but we are not ready right now",
    generator: (input) =>
      `Response: That makes sense. ${input || "Timing concerns are common."} The practical question is whether delaying the workflow change is costing more than testing a smaller rollout now.`,
  },
];

function trimTo(value: string, max: number) {
  if (value.length <= max) {
    return value;
  }
  return `${value.slice(0, Math.max(0, max - 3)).trim()}...`;
}

function titleCase(value: string) {
  return value
    .split(" ")
    .map((part) => (part ? `${part[0]!.toUpperCase()}${part.slice(1)}` : part))
    .join(" ");
}

type RoleProfile = {
  label: string;
  slug: string;
  objective: string;
  nextStep: string;
};

type ToolProfile = {
  label: string;
  slug: string;
  focus: string;
};

type PageQualityTracker = {
  seenSlugs: Set<string>;
  seenHashes: Set<string>;
  recentTokensByKind: Map<SeoLandingKind, string[][]>;
};

const ROLE_PROFILES: RoleProfile[] = [
  {
    label: "sales",
    slug: "sales",
    objective: "qualify intent, surface the right offer, and move the buyer toward a revenue action",
    nextStep: "book a meeting, confirm buying intent, or route the lead into the next sales stage",
  },
  {
    label: "support",
    slug: "support",
    objective: "resolve issues quickly and remove repetitive support pressure from the team",
    nextStep: "collect the one missing detail, confirm the fix, or escalate with proper context",
  },
  {
    label: "hr",
    slug: "hr",
    objective: "screen inbound candidates with structure and collect decision-ready hiring information",
    nextStep: "shortlist qualified applicants or close the loop professionally",
  },
  {
    label: "assistant",
    slug: "assistant",
    objective: "handle operational coordination, handoffs, and high-volume routine communication",
    nextStep: "confirm the request, trigger the task, or route it to the right teammate",
  },
  {
    label: "automation",
    slug: "automation",
    objective: "orchestrate workflow logic between channels, knowledge, and business systems",
    nextStep: "trigger the next system action with clean operational context",
  },
];

const TOOL_TARGETS: ToolProfile[] = [
  { label: "sales script", slug: "sales-script", focus: "first-response structure and conversion language" },
  { label: "dm reply", slug: "dm-reply", focus: "short direct replies for social and messaging channels" },
  { label: "customer support reply", slug: "customer-support-reply", focus: "resolution-first support communication" },
  { label: "follow-up message", slug: "follow-up-message", focus: "re-engagement and reminder workflows" },
  { label: "objection handler", slug: "objection-handler", focus: "pricing, timing, and trust objections" },
];

function createQualityTracker(): PageQualityTracker {
  return {
    seenSlugs: new Set<string>(),
    seenHashes: new Set<string>(),
    recentTokensByKind: new Map<SeoLandingKind, string[][]>(),
  };
}

function normalizeContentTokens(page: SeoLandingPage) {
  return [
    page.keyword,
    page.h1,
    page.intro,
    page.workflowBody,
    page.benefits.join(" "),
    page.exampleCustomerMessage,
    page.exampleAiResponse,
  ]
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length > 3);
}

function jaccardSimilarity(left: string[], right: string[]) {
  const leftSet = new Set(left);
  const rightSet = new Set(right);
  const intersection = Array.from(leftSet).filter((token) => rightSet.has(token)).length;
  const union = new Set([...leftSet, ...rightSet]).size;
  return union === 0 ? 0 : intersection / union;
}

function rememberTokens(tracker: PageQualityTracker, page: SeoLandingPage, tokens: string[]) {
  const current = tracker.recentTokensByKind.get(page.kind) ?? [];
  current.push(tokens);
  if (current.length > 12) {
    current.shift();
  }
  tracker.recentTokensByKind.set(page.kind, current);
}

function pushLandingPage(list: SeoLandingPage[], tracker: PageQualityTracker, page: SeoLandingPage) {
  if (!page.slug || tracker.seenSlugs.has(page.slug)) {
    return;
  }
  const contentSource = [
    page.keyword,
    page.h1,
    page.intro,
    page.workflowBody,
    page.benefits.join("|"),
    page.exampleCustomerMessage,
    page.exampleAiResponse,
  ].join("||");
  const contentHash = crypto.createHash("sha1").update(contentSource).digest("hex");
  if (tracker.seenHashes.has(contentHash)) {
    return;
  }
  const tokens = normalizeContentTokens(page);
  const recentTokens = tracker.recentTokensByKind.get(page.kind) ?? [];
  if (recentTokens.some((existing) => jaccardSimilarity(existing, tokens) > 0.7)) {
    return;
  }
  tracker.seenSlugs.add(page.slug);
  tracker.seenHashes.add(contentHash);
  rememberTokens(tracker, page, tokens);
  list.push(page);
}

function toolSlugs() {
  return TOOL_PAGES.map((tool) => tool.slug);
}

function buildIndustryPage(industry: IndustryProfile): SeoLandingPage {
  const keyword = `AI for ${industry.label}`;
  return {
    slug: `ai-for-${industry.slug}`,
    kind: "industry",
    keyword,
    title: `${titleCase(keyword)} | Workflow Guide and Use Cases`,
    metaTitle: trimTo(`${titleCase(keyword)} | Well Streak AI`, 60),
    metaDescription: trimTo(
      `${titleCase(keyword)} for teams that need ${industry.workflow}. See benefits, workflow examples, FAQs, and a faster way to deploy AI automation.`,
      155,
    ),
    h1: titleCase(keyword),
    intro: `${titleCase(keyword)} helps ${industry.label} teams automate ${industry.workflow}. WellStreak AI positions Sales, Support, and HR employees around the workflows that drive ${industry.benefit}.`,
    workflowHeading: `${titleCase(industry.label)} workflow automation`,
    workflowBody: `In ${industry.label}, the usual failure point is slow or inconsistent communication across inbound demand, follow-ups, and service requests. A structured AI workforce keeps the response loop moving by qualifying intent, routing the conversation, and triggering the next business action without waiting on manual intervention.`,
    benefitsHeading: `Why ${industry.label} teams use WellStreak AI`,
    benefits: [
      `Automate ${industry.workflow}`,
      `Reduce operational drag and improve ${industry.benefit}`,
      `Deploy role-based AI employees instead of generic chatbot scripts`,
    ],
    exampleHeading: `Example ${industry.label} automation scenario`,
    exampleCustomerMessage: `Hi, I need help with ${industry.scenario}.`,
    exampleAiResponse: "Sure. I can help with that. What is the main outcome you want to improve first?",
    faq: [
      {
        question: `How does AI help ${industry.label} businesses?`,
        answer: `It helps by automating ${industry.workflow}, improving consistency, and reducing the time it takes to move a lead or request to the next step.`,
      },
      {
        question: `Can WellStreak AI work across WhatsApp, Instagram, and website chat for ${industry.label}?`,
        answer: "Yes. The platform is designed to run the same structured operating logic across multiple messaging channels.",
      },
      {
        question: `What should ${industry.label} teams automate first?`,
        answer: "Most teams start with the highest-volume conversation type: new inquiries, follow-ups, booking requests, or support replies.",
      },
    ],
    relatedSlugs: [`ai-${TASKS[0]!.slug}-automation`, `ai-${TASKS[1]!.slug}-automation`, `${CHANNELS[0]!.slug}-ai-automation`],
    toolSlugs: toolSlugs().slice(0, 3),
    ctaTitle: `Launch ${titleCase(industry.label)} AI workflows faster`,
    ctaCopy: `Create a workspace, train your AI employees, and start automating ${industry.workflow} with measurable operating control.`,
    articleTypeLabel: "Industry AI guide",
  };
}

function buildTaskPage(task: TaskProfile): SeoLandingPage {
  const keyword = `AI ${task.label} automation`;
  return {
    slug: `ai-${task.slug}-automation`,
    kind: "task",
    keyword,
    title: `${titleCase(keyword)} | Process Blueprint`,
    metaTitle: trimTo(`${titleCase(keyword)} | Well Streak AI`, 60),
    metaDescription: trimTo(
      `${titleCase(keyword)} with role-based workflows, channel routing, and measurable outcomes. Learn how to automate ${task.label} without losing context.`,
      155,
    ),
    h1: titleCase(keyword),
    intro: `${titleCase(keyword)} gives teams a repeatable way to ${task.objective}. Instead of handling ${task.label} manually, WellStreak AI structures the conversation path and keeps every reply moving toward a business outcome.`,
    workflowHeading: `How ${task.label} automation works`,
    workflowBody: `The workflow starts with intent detection. The AI employee then asks one focused question, checks the business rule that matters next, and triggers the right action across messaging, routing, or follow-up. That is how ${task.label} becomes operationally consistent instead of reactive.`,
    benefitsHeading: `Benefits of automating ${task.label}`,
    benefits: [
      task.outcome,
      `Keep ${task.label} aligned to one structured workflow instead of agent-by-agent variation`,
      `Scale communication volume without increasing frontline staffing pressure`,
    ],
    exampleHeading: `Example ${task.label} conversation`,
    exampleCustomerMessage: `I need help with ${task.label}.`,
    exampleAiResponse: "Understood. What is the one thing you need resolved first?",
    faq: [
      {
        question: `What is the fastest use case for ${task.label} automation?`,
        answer: "Teams usually start where volume is highest and response speed matters most: inbound leads, booking requests, or repetitive support questions.",
      },
      {
        question: `Can AI automate ${task.label} without sounding robotic?`,
        answer: "Yes. The best results come from short, human-style prompts, role-specific logic, and one-question conversation design.",
      },
      {
        question: `Does ${task.label} automation replace human teams?`,
        answer: "No. It removes repetitive conversation work so humans can focus on complex decisions and exceptions.",
      },
    ],
    relatedSlugs: [`ai-for-${INDUSTRIES[0]!.slug}`, `ai-for-${INDUSTRIES[1]!.slug}`, `${CHANNELS[1]!.slug}-ai-automation`],
    toolSlugs: toolSlugs().slice(0, 2),
    ctaTitle: `Deploy ${task.label} automation in one workspace`,
    ctaCopy: `WellStreak AI connects role-based employees, channel routing, and internal knowledge so ${task.label} becomes predictable at scale.`,
    articleTypeLabel: "Automation task guide",
  };
}
function buildChannelPage(channel: ChannelProfile): SeoLandingPage {
  const keyword = `${channel.label} AI automation`;
  return {
    slug: `${channel.slug}-ai-automation`,
    kind: "channel",
    keyword,
    title: `${titleCase(keyword)} | Messaging Workflow Guide`,
    metaTitle: trimTo(`${titleCase(keyword)} | Well Streak AI`, 60),
    metaDescription: trimTo(
      `${titleCase(keyword)} for faster replies, cleaner routing, and better lead handling. Learn how WellStreak AI runs structured conversations on ${channel.label}.`,
      155,
    ),
    h1: titleCase(keyword),
    intro: `${titleCase(keyword)} is useful when teams need faster response times on ${channel.label} without adding manual message handling. WellStreak AI turns ${channel.label} into a structured operating surface instead of a reactive inbox.`,
    workflowHeading: `${titleCase(channel.label)} workflow design`,
    workflowBody: channel.useCase,
    benefitsHeading: `What teams gain from ${channel.label} AI automation`,
    benefits: [
      `Respond faster on ${channel.label}`,
      "Route conversations by role, intent, and business priority",
      "Keep message quality consistent across every shift",
    ],
    exampleHeading: `Example ${channel.label} reply path`,
    exampleCustomerMessage: `Hi, I want pricing details on ${channel.label}.`,
    exampleAiResponse: "Sure. Which product or service are you asking about?",
    faq: [
      {
        question: `What can AI automate on ${channel.label}?`,
        answer: "It can automate lead qualification, support routing, pricing replies, booking requests, and structured follow-ups.",
      },
      {
        question: `Does ${channel.label} AI automation work for sales and support?`,
        answer: "Yes. The channel stays the same while the AI employee role and objective change behind the scenes.",
      },
      {
        question: `Why is ${channel.label} automation important?`,
        answer: "Because response speed on messaging channels directly affects conversion, retention, and customer trust.",
      },
    ],
    relatedSlugs: [`ai-${TASKS[2]!.slug}-automation`, `ai-${TASKS[3]!.slug}-automation`, `ai-for-${INDUSTRIES[2]!.slug}`],
    toolSlugs: [toolSlugs()[1]!, toolSlugs()[2]!],
    ctaTitle: `Turn ${channel.label} into a revenue and support workflow`,
    ctaCopy: "Connect your channel, apply role-based AI employees, and move every message toward the next business action.",
    articleTypeLabel: "Messaging automation guide",
  };
}

function buildCompetitorPage(competitor: CompetitorProfile): SeoLandingPage {
  const keyword = `${competitor.label} alternative`;
  return {
    slug: `${competitor.slug}-alternative`,
    kind: "competitor",
    keyword,
    title: `${titleCase(keyword)} | WellStreak AI Comparison`,
    metaTitle: trimTo(`${titleCase(keyword)} | Well Streak AI`, 60),
    metaDescription: trimTo(
      `${titleCase(keyword)} for teams that need role-based AI employees, structured workflows, and measurable operating control instead of isolated chat tooling.`,
      155,
    ),
    h1: titleCase(keyword),
    intro: `If you are evaluating a ${competitor.label} alternative, the real comparison is not only chat features. It is whether the platform gives your team operational structure, role-specific behavior, and measurable business outcomes.`,
    workflowHeading: `Where WellStreak AI differs from ${competitor.label}`,
    workflowBody: competitor.gap,
    benefitsHeading: `Why teams switch from ${competitor.label}`,
    benefits: [
      "Role-based Sales, Support, and HR AI employees instead of one generic assistant layer",
      "Better alignment between conversation quality and measurable business actions",
      "A public-site, tools, blog, and workforce system designed to support full-funnel operations",
    ],
    exampleHeading: "Example alternative evaluation scenario",
    exampleCustomerMessage: `We need something more structured than ${competitor.label}.`,
    exampleAiResponse: "Understood. Which part of the workflow is breaking first: lead response, support handling, or hiring?",
    faq: [
      {
        question: `Why consider a ${competitor.label} alternative?`,
        answer: "Teams usually switch when they need more structure, stronger role-specific workflows, or better multi-team operational control.",
      },
      {
        question: `Is WellStreak AI only a chatbot alternative to ${competitor.label}?`,
        answer: "No. It is positioned as an AI workforce platform with role-specific employees, public acquisition tools, and operational analytics.",
      },
      {
        question: `Who should compare WellStreak AI with ${competitor.label}?`,
        answer: "Founders and operators who want to automate lead handling, support, and hiring in one system rather than buying disconnected tools.",
      },
    ],
    relatedSlugs: [`ai-for-${INDUSTRIES[3]!.slug}`, `ai-${TASKS[4]!.slug}-automation`, `${CHANNELS[2]!.slug}-ai-automation`],
    toolSlugs: toolSlugs().slice(0, 2),
    ctaTitle: "Compare chat tooling with an AI workforce platform",
    ctaCopy: "See how WellStreak AI replaces fragmented chat tooling with structured digital employees and clearer operating logic.",
    articleTypeLabel: "Competitor alternative page",
  };
}

function buildProblemPage(problem: ProblemProfile): SeoLandingPage {
  const keyword = `how to ${problem.label}`;
  return {
    slug: `how-to-${problem.slug}`,
    kind: "problem",
    keyword,
    title: `${titleCase(keyword)} | Practical Guide`,
    metaTitle: trimTo(`${titleCase(keyword)} | Well Streak AI`, 60),
    metaDescription: trimTo(
      `${titleCase(keyword)} with structured AI employees, message routing, and faster follow-up workflows. Learn the steps and common mistakes to avoid.`,
      155,
    ),
    h1: titleCase(keyword),
    intro: `${titleCase(keyword)} usually becomes urgent once teams start missing leads, slowing support, or losing follow-up consistency. WellStreak AI addresses the process gap by turning repeated conversation tasks into structured workflows.`,
    workflowHeading: `How to solve ${problem.label}`,
    workflowBody: `${problem.pain} ${problem.fix}`,
    benefitsHeading: `What changes when you fix ${problem.label}`,
    benefits: [
      "More consistent response quality",
      "Faster execution across channels and teams",
      "Cleaner measurement around conversion, retention, and operational effort",
    ],
    exampleHeading: "Example fix path",
    exampleCustomerMessage: `We need to ${problem.label}.`,
    exampleAiResponse: "Understood. Which channel or workflow is causing the biggest delay right now?",
    faq: [
      {
        question: `What is the first step to ${problem.label}?`,
        answer: "Start by identifying the highest-volume message flow, then define the one question and one next action the AI should handle first.",
      },
      {
        question: `Can AI really help ${problem.label}?`,
        answer: "Yes, when the workflow is structured around intent detection, clear escalation rules, and strong internal knowledge.",
      },
      {
        question: `What usually causes teams to fail when trying to ${problem.label}?`,
        answer: "They use generic scripts without role context, workflow logic, or clear success metrics.",
      },
    ],
    relatedSlugs: [`ai-${TASKS[5]!.slug}-automation`, `ai-for-${INDUSTRIES[4]!.slug}`, `${CHANNELS[3]!.slug}-ai-automation`],
    toolSlugs: [toolSlugs()[3]!, toolSlugs()[4]!],
    ctaTitle: `Fix the workflow behind ${problem.label}`,
    ctaCopy: `Use WellStreak AI to standardize the conversation logic, route correctly, and turn repeated operational problems into controlled workflows.`,
    articleTypeLabel: "How-to guide",
  };
}

function buildIntegrationPage(integration: IntegrationProfile): SeoLandingPage {
  const keyword = `${integration.label} AI automation`;
  return {
    slug: `${integration.slug}-ai-automation`,
    kind: "integration",
    keyword,
    title: `${titleCase(keyword)} | Integration Workflow`,
    metaTitle: trimTo(`${titleCase(keyword)} | Well Streak AI`, 60),
    metaDescription: trimTo(
      `${titleCase(keyword)} with conversation routing, follow-up actions, and operational sync between messaging and business systems.`,
      155,
    ),
    h1: titleCase(keyword),
    intro: `${titleCase(keyword)} matters when your team needs messaging workflows to trigger real business actions. WellStreak AI connects conversations to the systems where your pipeline, schedules, and operational records already live.`,
    workflowHeading: `How ${integration.label} connects to AI workflows`,
    workflowBody: integration.workflow,
    benefitsHeading: `Why teams connect ${integration.label}`,
    benefits: [
      "Reduce manual data transfer between chats and business systems",
      "Trigger next-step actions from live conversations",
      "Create a tighter internal loop between messaging and operations",
    ],
    exampleHeading: `Example ${integration.label} automation scenario`,
    exampleCustomerMessage: `Can this sync with ${integration.label}?`,
    exampleAiResponse: `Yes. What workflow do you want ${integration.label} to support first?`,
    faq: [
      {
        question: `Why use ${integration.label} with WellStreak AI?`,
        answer: "Because conversations become more valuable when they can update records, schedules, or follow-up systems automatically.",
      },
      {
        question: `What workflows are common with ${integration.label}?`,
        answer: "Lead capture, contact sync, booking confirmation, status updates, and reporting loops are the most common first deployments.",
      },
      {
        question: `Does ${integration.label} AI automation help sales and support?`,
        answer: "Yes. The integration layer supports both revenue workflows and service workflows.",
      },
    ],
    relatedSlugs: [`ai-${TASKS[6]!.slug}-automation`, `ai-for-${INDUSTRIES[5]!.slug}`, `${CHANNELS[4]!.slug}-ai-automation`],
    toolSlugs: toolSlugs().slice(0, 2),
    ctaTitle: `Connect ${integration.label} to your AI workforce`,
    ctaCopy: `Use WellStreak AI to connect conversations with the systems that run your pipeline, schedules, and reporting.`,
    articleTypeLabel: "Integration guide",
  };
}

function buildComboPage(
  slug: string,
  kind: SeoLandingKind,
  keyword: string,
  intro: string,
  workflowHeading: string,
  workflowBody: string,
  benefits: string[],
  exampleCustomerMessage: string,
  exampleAiResponse: string,
  faq: SeoFaq[],
  relatedSlugs: string[],
  ctaTitle: string,
  ctaCopy: string,
  articleTypeLabel: string,
): SeoLandingPage {
  const title = `${titleCase(keyword)} | Well Streak AI`;
  return {
    slug,
    kind,
    keyword,
    title,
    metaTitle: trimTo(title, 60),
    metaDescription: trimTo(
      `${titleCase(keyword)} with industry-specific workflows, FAQs, and role-based AI employee examples for faster conversion and support outcomes.`,
      155,
    ),
    h1: titleCase(keyword),
    intro,
    workflowHeading,
    workflowBody,
    benefitsHeading: `Benefits of ${keyword}`,
    benefits,
    exampleHeading: `Example ${keyword} scenario`,
    exampleCustomerMessage,
    exampleAiResponse,
    faq,
    relatedSlugs,
    toolSlugs: toolSlugs().slice(0, 3),
    ctaTitle,
    ctaCopy,
    articleTypeLabel,
  };
}
function buildAllLandingPages() {
  const pages: SeoLandingPage[] = [];
  const seen = createQualityTracker();

  INDUSTRIES.forEach((industry) => pushLandingPage(pages, seen, buildIndustryPage(industry)));
  TASKS.forEach((task) => pushLandingPage(pages, seen, buildTaskPage(task)));
  CHANNELS.forEach((channel) => pushLandingPage(pages, seen, buildChannelPage(channel)));
  COMPETITORS.forEach((competitor) => pushLandingPage(pages, seen, buildCompetitorPage(competitor)));
  PROBLEMS.forEach((problem) => pushLandingPage(pages, seen, buildProblemPage(problem)));
  INTEGRATIONS.forEach((integration) => pushLandingPage(pages, seen, buildIntegrationPage(integration)));
  INDUSTRIES.forEach((industry) => pushLandingPage(pages, seen, buildIndustryLeadPage(industry)));
  INDUSTRIES.forEach((industry) => pushLandingPage(pages, seen, buildIndustrySupportPage(industry)));

  INDUSTRIES.slice(0, 320).forEach((industry) => {
    TASKS.slice(0, 90).forEach((task) => {
      pushLandingPage(
        pages,
        seen,
        buildComboPage(
          `ai-${task.slug}-automation-for-${industry.slug}`,
          "industry_task",
          `AI ${task.label} automation for ${industry.label}`,
          `AI ${task.label} automation for ${industry.label} teams works best when the workflow is built around ${industry.workflow}. WellStreak AI combines role-based conversation handling with operational control so ${task.label} does not depend on manual follow-up discipline.`,
          `${titleCase(industry.label)} workflow for ${task.label}`,
          `The system detects the incoming request, asks one relevant question, then routes the conversation toward the exact next step needed for ${task.label}. In ${industry.label}, that means preserving response speed while aligning the conversation to a real business workflow.`,
          [
            `${task.outcome}`,
            `Adapt ${task.label} to ${industry.label} workflows instead of using generic scripts`,
            "Give leadership clearer visibility into how conversations convert into outcomes",
          ],
          `We need help with ${task.label} for our ${industry.label} business.`,
          `Sure. Which part of the ${industry.label} workflow do you want to improve first?`,
          [
            {
              question: `Why use AI ${task.label} automation for ${industry.label}?`,
              answer: `Because ${industry.label} teams usually need faster communication and a repeatable next-step workflow around ${task.label}.`,
            },
            {
              question: `What is the best first deployment for ${industry.label} teams?`,
              answer: "Start with the highest-volume conversation type linked to revenue or service performance.",
            },
          ],
          [`ai-for-${industry.slug}`, `ai-${task.slug}-automation`, `${CHANNELS[0]!.slug}-ai-automation`],
          `Deploy ${task.label} workflows for ${industry.label}`,
          `Create a WellStreak AI workspace and automate ${task.label} with the structure ${industry.label} teams need.`,
          "Industry automation page",
        ),
      );
    });
  });

  CHANNELS.slice(0, 80).forEach((channel) => {
    TASKS.slice(0, 50).forEach((task) => {
      pushLandingPage(
        pages,
        seen,
        buildComboPage(
          `${channel.slug}-${task.slug}-automation`,
          "channel_task",
          `${channel.label} ${task.label} automation`,
          `${titleCase(channel.label)} ${task.label} automation helps teams keep message handling fast on ${channel.label} while still following a clear business workflow.`,
          `${titleCase(channel.label)} handling for ${task.label}`,
          `The AI employee listens on ${channel.label}, detects whether the message belongs to ${task.label}, and pushes the conversation forward with one relevant next-step question or action.`,
          [
            `Reduce message lag on ${channel.label}`,
            `Make ${task.label} more consistent across inbound conversation volume`,
            "Keep routing, follow-up, and escalation logic visible to the business",
          ],
          `I am messaging on ${channel.label} about ${task.label}.`,
          "Understood. What is the main result you want from this conversation?",
          [
            {
              question: `Why automate ${task.label} on ${channel.label}?`,
              answer: "Because that is where speed and consistency usually matter most for conversion or service quality.",
            },
            {
              question: `Can AI keep replies human on ${channel.label}?`,
              answer: "Yes, when the prompt design stays short, direct, and role-specific.",
            },
          ],
          [`${channel.slug}-ai-automation`, `ai-${task.slug}-automation`, `ai-for-${INDUSTRIES[6]!.slug}`],
          `Turn ${channel.label} into a structured ${task.label} workflow`,
          `WellStreak AI helps you automate ${task.label} on ${channel.label} without losing quality or context.`,
          "Channel automation page",
        ),
      );
    });
  });

  INTEGRATIONS.slice(0, 100).forEach((integration) => {
    TASKS.slice(0, 40).forEach((task) => {
      pushLandingPage(
        pages,
        seen,
        buildComboPage(
          `${integration.slug}-${task.slug}-automation`,
          "integration_task",
          `${integration.label} ${task.label} automation`,
          `${titleCase(integration.label)} ${task.label} automation helps teams connect conversations with the systems that actually run follow-up and execution.`,
          `${titleCase(integration.label)} workflow for ${task.label}`,
          `When ${task.label} starts in chat but execution happens elsewhere, operations slow down. This workflow keeps ${integration.label} connected to the AI conversation so the next step is not lost between tools.`,
          [
            `Reduce tool-switching for ${task.label}`,
            "Keep operational records aligned with live conversations",
            "Create measurable workflows that move from message to execution faster",
          ],
          `We want ${task.label} to sync into ${integration.label}.`,
          `Understood. Which action should happen inside ${integration.label} first?`,
          [
            {
              question: `Why connect ${integration.label} to ${task.label} automation?`,
              answer: "Because conversations create value only when they trigger real business actions inside the rest of your stack.",
            },
            {
              question: `What is the easiest first use case with ${integration.label}?`,
              answer: "Most teams start with lead capture, scheduling, contact updates, or task creation.",
            },
          ],
          [`${integration.slug}-ai-automation`, `ai-${task.slug}-automation`, `ai-for-${INDUSTRIES[7]!.slug}`],
          `Connect ${integration.label} to ${task.label} workflows`,
          `Use WellStreak AI to turn chat events into real actions inside ${integration.label}.`,
          "Integration automation page",
        ),
      );
    });
  });

  COMPETITORS.slice(0, 100).forEach((competitor) => {
    INDUSTRIES.slice(0, 20).forEach((industry) => {
      pushLandingPage(
        pages,
        seen,
        buildComboPage(
          `${competitor.slug}-alternative-for-${industry.slug}`,
          "competitor_industry",
          `${competitor.label} alternative for ${industry.label}`,
          `Teams looking for a ${competitor.label} alternative for ${industry.label} usually want better workflow structure, cleaner qualification logic, and stronger reporting around revenue or support outcomes.`,
          `${titleCase(competitor.label)} alternative for ${titleCase(industry.label)}`,
          `The real comparison is whether the tool can support ${industry.workflow} with role-based operating logic. WellStreak AI is positioned around that structure instead of one generic conversation layer.`,
          [
            `Use AI employees designed around ${industry.workflow}`,
            `Move beyond basic chatbot logic when ${industry.label} teams need process control`,
            "Connect acquisition, service, and internal workflow data more cleanly",
          ],
          `We need a ${competitor.label} alternative for our ${industry.label} workflow.`,
          "Sure. Which workflow breaks first today: lead response, support, or follow-up?",
          [
            {
              question: `Why choose a ${competitor.label} alternative for ${industry.label}?`,
              answer: `Because ${industry.label} teams often need more specific workflow logic than generic chat products provide.`,
            },
            {
              question: `What should ${industry.label} teams compare first?`,
              answer: "Compare workflow control, role behavior, reporting depth, and channel coverage before comparing surface-level chat features.",
            },
          ],
          [`${competitor.slug}-alternative`, `ai-for-${industry.slug}`, `ai-${TASKS[8]!.slug}-automation`],
          "Replace fragmented chat tooling with structured AI operations",
          `See how WellStreak AI supports ${industry.label} teams with role-based digital employees instead of one-size-fits-all conversation tools.`,
          "Competitor alternative page",
        ),
      );
    });
  });

  PROBLEMS.slice(0, 200).forEach((problem) => {
    INDUSTRIES.slice(0, 30).forEach((industry) => {
      pushLandingPage(
        pages,
        seen,
        buildComboPage(
          `how-to-${problem.slug}-for-${industry.slug}`,
          "problem_industry",
          `how to ${problem.label} for ${industry.label}`,
          `When teams ask how to ${problem.label} for ${industry.label}, the usual answer is not another disconnected tool. It is a structured operating workflow built around ${industry.workflow}.`,
          `How ${industry.label} teams solve ${problem.label}`,
          `${problem.pain} In ${industry.label}, that usually shows up inside ${industry.workflow}. WellStreak AI gives the business a way to standardize the reply, route correctly, and measure what happens next.`,
          [
            `Make ${problem.label} part of a repeatable ${industry.label} workflow`,
            "Improve communication speed without sacrificing context",
            "Link conversation quality to measurable business outcomes",
          ],
          `How can we ${problem.label} in our ${industry.label} business?`,
          "The first step is to identify which message flow causes the most delay. Which one is it?",
          [
            {
              question: `What is the first step to ${problem.label} for ${industry.label}?`,
              answer: "Start with the highest-volume request type and define the one next action the AI should move every conversation toward.",
            },
            {
              question: `Does AI help ${industry.label} teams solve ${problem.label}?`,
              answer: "Yes, when the workflow is aligned to business rules, channels, and escalation logic instead of generic scripts.",
            },
          ],
          [`how-to-${problem.slug}`, `ai-for-${industry.slug}`, `ai-${TASKS[9]!.slug}-automation`],
          `Solve ${problem.label} with an industry-specific workflow`,
          `WellStreak AI helps ${industry.label} teams standardize the process behind ${problem.label} and move faster with less manual load.`,
          "Industry how-to page",
        ),
      );
    });
  });

  INTEGRATIONS.slice(0, 70).forEach((integration) => {
    INDUSTRIES.slice(0, 40).forEach((industry) => {
      pushLandingPage(
        pages,
        seen,
        buildComboPage(
          `${integration.slug}-for-${industry.slug}`,
          "integration_industry",
          `${integration.label} automation for ${industry.label}`,
          `${titleCase(integration.label)} automation for ${industry.label} becomes valuable when conversation data must trigger real actions tied to ${industry.workflow}.`,
          `${titleCase(integration.label)} workflows for ${titleCase(industry.label)}`,
          `Instead of manually passing information from chats into ${integration.label}, WellStreak AI can route the conversation and push the workflow toward the right operational step for ${industry.label}.`,
          [
            `Keep ${industry.workflow} aligned with live messaging`,
            "Reduce manual sync work between teams and tools",
            `Use AI conversations to trigger actions inside ${integration.label}`,
          ],
          `Can ${integration.label} help our ${industry.label} workflow?`,
          `Yes. Which part of the ${industry.label} process do you want ${integration.label} to support first?`,
          [
            {
              question: `Why connect ${integration.label} for ${industry.label}?`,
              answer: "Because faster conversations matter more when the next operational action can happen automatically inside the rest of the business stack.",
            },
            {
              question: "What is the best first workflow?",
              answer: "Choose the workflow with the highest message volume and the clearest next action: lead capture, booking, support handoff, or reporting sync.",
            },
          ],
          [`${integration.slug}-ai-automation`, `ai-for-${industry.slug}`, `ai-${TASKS[10]!.slug}-automation`],
          `Connect ${integration.label} to ${industry.label} conversations`,
          `Use WellStreak AI to turn live messaging into structured workflows that continue inside ${integration.label}.`,
          "Industry integration page",
        ),
      );
    });
  });

  ROLE_PROFILES.forEach((role) => {
    INDUSTRIES.slice(0, 320).forEach((industry) => {
      pushLandingPage(pages, seen, buildRoleIndustryPage(role, industry));
    });
  });

  TOOL_TARGETS.forEach((tool) => {
    INDUSTRIES.slice(0, 320).forEach((industry) => {
      pushLandingPage(pages, seen, buildToolIndustryPage(tool, industry));
    });
  });

  PROBLEMS.slice(0, 250).forEach((process) => {
    pushLandingPage(pages, seen, buildProcessPage(process));
  });

  return pages;
}
const ALL_SEO_LANDING_PAGES = buildAllLandingPages();
const SEO_PAGE_MAP = new Map(ALL_SEO_LANDING_PAGES.map((page) => [page.slug, page]));

function buildKeywordUniverse() {
  const keywords = new Set<string>();
  const push = (value: string) => {
    const normalized = value.trim().toLowerCase();
    if (normalized) {
      keywords.add(normalized);
    }
  };

  INDUSTRIES.forEach((industry) => {
    push(`AI for ${industry.label}`);
    push(`${industry.label} lead automation`);
    push(`${industry.label} customer support ai`);
    TASKS.slice(0, 60).forEach((task) => {
      push(`AI ${task.label} automation for ${industry.label}`);
      push(`${industry.label} ${task.label} automation`);
    });
    COMPETITORS.slice(0, 40).forEach((competitor) => {
      push(`${competitor.label} alternative for ${industry.label}`);
    });
    ROLE_PROFILES.forEach((role) => {
      push(`AI ${role.label} for ${industry.label}`);
    });
    TOOL_TARGETS.forEach((tool) => {
      push(`best AI ${tool.label} for ${industry.label}`);
    });
  });

  TASKS.forEach((task) => {
    push(`AI ${task.label} automation`);
    CHANNELS.slice(0, 60).forEach((channel) => {
      push(`${channel.label} ${task.label} automation`);
    });
    INTEGRATIONS.slice(0, 80).forEach((integration) => {
      push(`${integration.label} ${task.label} automation`);
    });
  });

  PROBLEMS.forEach((problem) => {
    push(`how to ${problem.label}`);
    push(`automate ${problem.label} with ai`);
    INDUSTRIES.slice(0, 60).forEach((industry) => {
      push(`how to ${problem.label} for ${industry.label}`);
    });
  });

  CHANNELS.forEach((channel) => push(`${channel.label} AI automation`));
  COMPETITORS.forEach((competitor) => push(`${competitor.label} alternative`));
  INTEGRATIONS.forEach((integration) => push(`${integration.label} AI automation`));

  return Array.from(keywords).sort();
}

const KEYWORD_UNIVERSE = buildKeywordUniverse();

function existingRelatedPages(slugs: string[]) {
  return slugs.map((slug) => SEO_PAGE_MAP.get(slug)).filter((page): page is SeoLandingPage => Boolean(page));
}

export function getSeoExpansionStats() {
  return {
    keywordCount: KEYWORD_UNIVERSE.length,
    pageCount: ALL_SEO_LANDING_PAGES.length,
    toolCount: TOOL_PAGES.length,
  };
}

function buildIndustryLeadPage(industry: IndustryProfile): SeoLandingPage {
  return buildComboPage(
    `${industry.slug}-lead-automation`,
    "industry_lead",
    `${industry.label} lead automation`,
    `${titleCase(industry.label)} lead automation works best when the conversation flow is built around ${industry.workflow}. WellStreak AI helps teams respond faster, qualify interest correctly, and keep every lead moving toward a business outcome.`,
    `${titleCase(industry.label)} lead workflow`,
    `In ${industry.label}, missed lead follow-up usually happens because replies, qualification, and next actions are spread across channels. WellStreak AI puts that lead motion into one operating workflow so the right question and next step happen without delay.`,
    [
      `Reduce missed leads in ${industry.label}`,
      "Qualify intent with one focused question at a time",
      `Move more conversations toward ${industry.benefit}`,
    ],
    `We need faster lead handling for our ${industry.label} business.`,
    "Sure. Which lead source matters most right now: website, WhatsApp, or Instagram?",
    [
      {
        question: `Why use lead automation for ${industry.label}?`,
        answer: `Because ${industry.label} teams usually lose momentum when high-intent inquiries wait too long for a structured next step.`,
      },
      {
        question: `What should ${industry.label} teams automate first?`,
        answer: "Start with first response, basic qualification, and follow-up scheduling for the highest-volume lead source.",
      },
    ],
    [`ai-for-${industry.slug}`, `ai-${TASKS[0]!.slug}-automation`, `${CHANNELS[0]!.slug}-ai-automation`],
    `Deploy a lead engine for ${industry.label}`,
    `Use WellStreak AI to turn inbound demand into a structured lead workflow built for ${industry.label}.`,
    "Industry lead automation page",
  );
}

function buildIndustrySupportPage(industry: IndustryProfile): SeoLandingPage {
  return buildComboPage(
    `${industry.slug}-customer-support-ai`,
    "industry_support",
    `${industry.label} customer support ai`,
    `${titleCase(industry.label)} customer support AI helps teams standardize support conversations while protecting response quality, escalation logic, and channel speed.`,
    `${titleCase(industry.label)} support workflow`,
    `When support teams in ${industry.label} handle the same issues repeatedly, service quality starts to depend on individual response habits. WellStreak AI keeps the workflow structured, asks for one missing detail, and routes only the edge cases that need a human.`,
    [
      `Improve support consistency in ${industry.label}`,
      "Reduce repetitive front-line support workload",
      "Preserve escalation quality with business context",
    ],
    `We need faster customer support for our ${industry.label} operations.`,
    "Understood. Which support request type creates the most delay today?",
    [
      {
        question: `What does customer support AI do for ${industry.label}?`,
        answer: "It handles repetitive support conversations, collects the next required detail, and routes complex issues with better context.",
      },
      {
        question: `Can AI reduce support load for ${industry.label} teams?`,
        answer: "Yes, especially when repetitive questions, booking issues, and status requests are draining front-line capacity.",
      },
    ],
    [`ai-for-${industry.slug}`, `ai-${TASKS[2]!.slug}-automation`, `${CHANNELS[1]!.slug}-ai-automation`],
    `Launch support workflows for ${industry.label}`,
    `Use WellStreak AI to deliver faster customer support with structured escalation logic for ${industry.label}.`,
    "Industry customer support page",
  );
}

function buildRoleIndustryPage(role: RoleProfile, industry: IndustryProfile): SeoLandingPage {
  return buildComboPage(
    `ai-${role.slug}-for-${industry.slug}`,
    "role_industry",
    `ai ${role.label} for ${industry.label}`,
    `AI ${role.label} for ${industry.label} should behave like an operator inside the business, not a generic chatbot. WellStreak AI aligns the role to ${industry.workflow} so each conversation moves toward the next useful action.`,
    `${titleCase(role.label)} workflow for ${titleCase(industry.label)}`,
    `${titleCase(role.label)} teams in ${industry.label} need a system that can ${role.objective}. That only works when the conversation logic follows the realities of ${industry.workflow} instead of generic prompts.`,
    [
      `${titleCase(role.label)} workflows adapted to ${industry.label}`,
      `Move the conversation toward ${role.nextStep}`,
      "Keep role behavior consistent across every channel",
    ],
    `How would AI ${role.label} help our ${industry.label} business?`,
    `It can help. Which ${industry.label} workflow do you want the ${role.label} role to improve first?`,
    [
      {
        question: `Why use AI ${role.label} for ${industry.label}?`,
        answer: `Because ${industry.label} teams need role-specific logic that can keep pace with real operational workflow pressure.`,
      },
      {
        question: `What makes AI ${role.label} work better in ${industry.label}?`,
        answer: "Industry knowledge, short focused replies, and a workflow that always moves to the next business action.",
      },
    ],
    [`ai-for-${industry.slug}`, `${industry.slug}-lead-automation`, `${industry.slug}-customer-support-ai`],
    `Deploy an AI ${role.label} workflow for ${industry.label}`,
    `Use WellStreak AI to launch role-specific AI employees tuned to how ${industry.label} teams actually operate.`,
    "Role and industry page",
  );
}

function buildToolIndustryPage(tool: ToolProfile, industry: IndustryProfile): SeoLandingPage {
  return buildComboPage(
    `best-ai-${tool.slug}-for-${industry.slug}`,
    "tool_industry",
    `best ai ${tool.label} for ${industry.label}`,
    `The best AI ${tool.label} for ${industry.label} should reflect the way ${industry.workflow} actually works. WellStreak AI combines tool-style output with live role behavior so teams can move from content generation into real operations.`,
    `${titleCase(tool.label)} workflow for ${titleCase(industry.label)}`,
    `${titleCase(industry.label)} teams rarely need a standalone generator. They need a system that uses ${tool.focus} inside the real conversation flow and turns that output into a measurable next action.`,
    [
      `Apply ${tool.focus} to ${industry.label} workflows`,
      "Move from generated content into live operational execution",
      "Keep responses aligned with channel, role, and business objective",
    ],
    `What is the best AI ${tool.label} for our ${industry.label} team?`,
    `The best option depends on which ${industry.label} workflow you want to improve first. What is the main outcome?`,
    [
      {
        question: `What makes the best AI ${tool.label} for ${industry.label}?`,
        answer: "It should connect generated output to the actual sales, support, or follow-up workflow instead of producing isolated text.",
      },
      {
        question: `Can WellStreak AI replace single-purpose generators?`,
        answer: "Yes, because it combines generator-style output with live AI employee execution across business channels.",
      },
    ],
    [`ai-for-${industry.slug}`, `ai-${TASKS[4]!.slug}-automation`, `${CHANNELS[2]!.slug}-ai-automation`],
    `Turn ${tool.label} output into an operating workflow`,
    `Use WellStreak AI to move beyond one-off generators and deploy the workflow your ${industry.label} team actually needs.`,
    "Tool and industry page",
  );
}

function buildProcessPage(process: ProblemProfile): SeoLandingPage {
  return buildComboPage(
    `automate-${process.slug}-with-ai`,
    "process",
    `automate ${process.label} with ai`,
    `If you want to automate ${process.label} with AI, the priority is not writing one clever reply. The priority is defining a workflow that can detect intent, ask one useful question, and move the conversation to the next operational action.`,
    `How to automate ${process.label} with AI`,
    `${process.pain} ${process.fix}`,
    [
      `Standardize how teams automate ${process.label}`,
      "Reduce manual decision delays in repetitive message workflows",
      "Connect customer intent with the next business action",
    ],
    `We want to automate ${process.label} with AI.`,
    "That makes sense. Which message source is creating the most manual work right now?",
    [
      {
        question: `What is the first step to automate ${process.label} with AI?`,
        answer: "Start with the most repetitive message type and define the single best next action the AI should trigger every time.",
      },
      {
        question: `Can WellStreak AI automate ${process.label} across channels?`,
        answer: "Yes. The same workflow logic can run across WhatsApp, Instagram, Messenger, and website chat when the business rules are clear.",
      },
    ],
    [`how-to-${process.slug}`, `ai-${TASKS[5]!.slug}-automation`, `${CHANNELS[3]!.slug}-ai-automation`],
    `Automate ${process.label} with a structured workflow`,
    `Use WellStreak AI to automate ${process.label} with role-based logic, internal knowledge, and business-safe routing.`,
    "Process automation page",
  );
}

export function getKeywordUniverse() {
  return KEYWORD_UNIVERSE;
}

export function getSeoLandingPage(slug: string) {
  return SEO_PAGE_MAP.get(slug) ?? null;
}

export function getAllSeoLandingPages() {
  return ALL_SEO_LANDING_PAGES;
}

export function getSeoPagesByKind(kind: SeoLandingKind) {
  return ALL_SEO_LANDING_PAGES.filter((page) => page.kind === kind);
}

export function getLatestSeoLandingPages(limit = 40) {
  return ALL_SEO_LANDING_PAGES.slice(-limit).reverse();
}

export function getTrendingSeoLandingPages(limit = 40) {
  const highIntentKinds: SeoLandingKind[] = [
    "industry_task",
    "role_industry",
    "tool_industry",
    "industry_lead",
    "industry_support",
    "process",
    "competitor_industry",
  ];
  return ALL_SEO_LANDING_PAGES.filter((page) => highIntentKinds.includes(page.kind)).slice(0, limit);
}

export function getSeoLandingSlugs() {
  return ALL_SEO_LANDING_PAGES.map((page) => page.slug);
}

export function getRelatedLandingPages(page: SeoLandingPage) {
  return existingRelatedPages(page.relatedSlugs).slice(0, 6);
}

export function getSeoToolPages() {
  return TOOL_PAGES;
}

export function getSeoToolPage(slug: string) {
  return TOOL_PAGES.find((tool) => tool.slug === slug) ?? null;
}

export function getSeoToolLinks(page: SeoLandingPage) {
  return page.toolSlugs
    .map((slug) => getSeoToolPage(slug))
    .filter((tool): tool is SeoToolPage => Boolean(tool));
}

export function getLandingCanonicalUrl(slug: string) {
  return `${BASE_URL}/${slug}`;
}

export function buildLandingSchemas(page: SeoLandingPage) {
  const canonicalUrl = getLandingCanonicalUrl(page.slug);
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: page.h1,
    description: page.metaDescription,
    mainEntityOfPage: canonicalUrl,
    author: {
      "@type": "Organization",
      name: "Well Streak AI",
    },
    publisher: {
      "@type": "Organization",
      name: "Well Streak AI",
      logo: {
        "@type": "ImageObject",
        url: `${BASE_URL}/favicon.png`,
      },
    },
    dateModified: new Date().toISOString(),
    articleSection: page.articleTypeLabel,
    keywords: page.keyword,
  };

  const breadcrumbSchema = {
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
        name: page.h1,
        item: canonicalUrl,
      },
    ],
  };

  return {
    faqSchema,
    articleSchema,
    breadcrumbSchema,
  };
}

export function generateSeoToolOutput(slug: string, input: string) {
  const tool = getSeoToolPage(slug);
  if (!tool) {
    return "No generator found for this tool.";
  }
  return tool.generator(input);
}
