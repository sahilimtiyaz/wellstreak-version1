import { CHANNELS, INTEGRATIONS, PROBLEMS, TASKS } from "@/lib/seo-datasets";
import { getSeoToolPages, generateSeoToolOutput } from "@/lib/seo-expansion";

export const PENDING_TEMPLATE_INSTALL_KEY = "wellstreak:pending-automation-template";
const BASE_URL = "https://wellstreakai.com";

type ShareKind = "tool" | "template";

export type PublicSharePayload = {
  version: 1;
  kind: ShareKind;
  slug: string;
  input?: string;
};

export type AutomationTemplateProfile = {
  slug: string;
  dashboardTemplateId:
    | "lead_capture"
    | "support_routing"
    | "discount_offer"
    | "follow_up"
    | "appointment_booking";
  title: string;
  description: string;
  summary: string;
  industryFit: string[];
  channelFit: string[];
  workflowSteps: string[];
  diagram: string[];
  useCase: string;
  installLabel: string;
};

export type CustomerStory = {
  slug: string;
  companyName: string;
  industry: string;
  headline: string;
  summary: string;
  challenge: string;
  outcome: string;
  channels: string[];
  employees: string[];
  metrics: Array<{ label: string; value: string }>;
  quote: string;
};

export type PublicInsight = {
  slug: string;
  title: string;
  summary: string;
  intro: string;
  bulletInsights: string[];
  recommendations: string[];
  relatedLinks: string[];
};

export type DemoTranscript = {
  slug: string;
  title: string;
  summary: string;
  role: string;
  industry: string;
  transcript: Array<{ speaker: "customer" | "ai"; message: string }>;
  outcome: string;
  relatedLinks: string[];
};

export type DirectoryEntry = {
  slug: string;
  title: string;
  summary: string;
  bullets: string[];
  ctaHref: string;
};

const AUTOMATION_TEMPLATES: AutomationTemplateProfile[] = [
  {
    slug: "lead-follow-up-automation",
    dashboardTemplateId: "lead_capture",
    title: "Lead Follow-Up Automation",
    description: "Automatically qualifies inbound price or product inquiries and tags the contact as a lead.",
    summary: "Best for teams that need faster qualification on website chat, WhatsApp, and Instagram.",
    industryFit: ["real estate", "coaching", "service businesses", "agencies"],
    channelFit: ["whatsapp", "instagram", "website chat"],
    workflowSteps: [
      "Detect pricing or product intent",
      "Ask one qualifying question",
      "Capture lead signal",
      "Tag contact as lead",
    ],
    diagram: ["Customer message", "Intent detection", "Qualification question", "Lead tag"],
    useCase: "When a prospect asks about pricing, the workflow responds instantly, qualifies the opportunity, and preserves the lead for follow-up.",
    installLabel: "Install lead follow-up template",
  },
  {
    slug: "whatsapp-support-automation",
    dashboardTemplateId: "support_routing",
    title: "WhatsApp Support Automation",
    description: "Detects complaint or support intent, tags the issue, and routes it for faster resolution.",
    summary: "Useful for teams handling repetitive support volume on WhatsApp and website chat.",
    industryFit: ["ecommerce", "education", "healthcare", "hospitality"],
    channelFit: ["whatsapp", "website chat", "facebook messenger"],
    workflowSteps: [
      "Detect support or complaint language",
      "Tag support issue",
      "Notify team or escalate",
      "Keep the thread organized",
    ],
    diagram: ["Customer complaint", "Support intent", "Issue tag", "Team notification"],
    useCase: "This template is designed for businesses that need calm first responses while maintaining visibility into open issues.",
    installLabel: "Install support routing template",
  },
  {
    slug: "instagram-dm-responder",
    dashboardTemplateId: "discount_offer",
    title: "Instagram DM Responder",
    description: "Handles inbound pricing questions and sends a conversion-focused response with a timely offer.",
    summary: "Designed for businesses turning Instagram DMs into qualified pipeline.",
    industryFit: ["coaching", "beauty", "fitness", "real estate"],
    channelFit: ["instagram", "facebook messenger"],
    workflowSteps: [
      "Detect pricing inquiry",
      "Offer structured pricing response",
      "Present discount or next step",
    ],
    diagram: ["Instagram DM", "Pricing detection", "Offer response"],
    useCase: "Businesses use this when Instagram is their first-response channel and price hesitation is slowing conversion.",
    installLabel: "Install Instagram DM template",
  },
  {
    slug: "appointment-booking-automation",
    dashboardTemplateId: "appointment_booking",
    title: "Appointment Booking Automation",
    description: "Recognizes booking intent and sends available slots without waiting for manual replies.",
    summary: "Works for consultations, site visits, discovery calls, and intake scheduling.",
    industryFit: ["salon", "dental clinic", "consulting", "property management"],
    channelFit: ["website chat", "whatsapp", "instagram"],
    workflowSteps: [
      "Detect booking request",
      "Send available slots",
      "Prompt user to confirm one slot",
    ],
    diagram: ["Booking request", "Slot response", "Confirmation prompt"],
    useCase: "This template is built for businesses that lose bookings because response times are too slow outside working hours.",
    installLabel: "Install booking template",
  },
  {
    slug: "inactive-lead-follow-up",
    dashboardTemplateId: "follow_up",
    title: "Inactive Lead Follow-Up",
    description: "Sends a timed follow-up to prospects who stop responding after the initial inquiry.",
    summary: "Useful for pipeline recovery without manually chasing every inactive conversation.",
    industryFit: ["saas", "agencies", "education", "insurance"],
    channelFit: ["whatsapp", "email", "website chat"],
    workflowSteps: [
      "Wait for inactivity window",
      "Send follow-up message",
      "Prompt for next action",
    ],
    diagram: ["Lead goes quiet", "Delay window", "Follow-up message"],
    useCase: "Use this to recover opportunities that go cold after the first conversation or after a demo invite.",
    installLabel: "Install follow-up template",
  },
];

const CUSTOMER_STORIES: CustomerStory[] = [
  {
    slug: "real-estate-lead-speed",
    companyName: "Northline Properties",
    industry: "Real Estate",
    headline: "A real estate team cut first-response lag on inbound leads.",
    summary: "Northline used WellStreak AI to respond across WhatsApp and website chat without adding agents.",
    challenge: "Manual lead response was too slow during evenings and weekends, so qualified buyers were dropping off before a follow-up happened.",
    outcome: "The business created one lead-handling workflow across web and WhatsApp, which made qualification faster and kept site visit requests moving.",
    channels: ["WhatsApp", "Website Chat"],
    employees: ["Sales AI", "Support AI"],
    metrics: [
      { label: "First-response speed", value: "< 2 min" },
      { label: "Lead qualification coverage", value: "24/7" },
      { label: "Missed inquiries reduced", value: "High-volume windows stabilized" },
    ],
    quote: "We stopped treating chat like an inbox and started treating it like an operating system for inbound buyers.",
  },
  {
    slug: "coaching-instagram-dms",
    companyName: "ScaleCoach Studio",
    industry: "Coaching",
    headline: "A coaching business turned Instagram DMs into a structured consult funnel.",
    summary: "WellStreak AI helped the team handle repeated pricing and program-fit questions without losing tone quality.",
    challenge: "The founder was answering the same DM questions every day, which slowed follow-up and reduced availability for calls.",
    outcome: "The AI employee now qualifies interest, shares the right next step, and keeps high-intent conversations moving toward booking.",
    channels: ["Instagram", "Website Chat"],
    employees: ["Sales AI"],
    metrics: [
      { label: "DM coverage", value: "Always on" },
      { label: "Founder time recovered", value: "Meaningful daily reduction" },
      { label: "Consult booking consistency", value: "Improved" },
    ],
    quote: "The biggest win was consistency. Every interested lead now gets a clear next step.",
  },
  {
    slug: "education-support-routing",
    companyName: "BrightBridge Academy",
    industry: "Education",
    headline: "An education brand organized repetitive support queries into a cleaner workflow.",
    summary: "Support AI handled common questions while routing edge cases to the right team member.",
    challenge: "Admissions and support messages were mixed together, creating response delays and unnecessary manual triage.",
    outcome: "The team separated support from admissions logic, which reduced confusion and improved response quality.",
    channels: ["WhatsApp", "Facebook Messenger"],
    employees: ["Support AI", "Sales AI"],
    metrics: [
      { label: "Support triage quality", value: "Structured" },
      { label: "Admissions clarity", value: "Improved" },
      { label: "Manual routing load", value: "Reduced" },
    ],
    quote: "We finally had one system deciding what was support and what was admissions.",
  },
  {
    slug: "dental-booking-workflows",
    companyName: "CityCare Dental",
    industry: "Dental Clinic",
    headline: "A clinic standardized booking conversations across website chat and WhatsApp.",
    summary: "The practice used booking automation to handle appointment intent and reduce after-hours leakage.",
    challenge: "Patients often messaged when the front desk was offline, which meant appointment opportunities cooled down by the next day.",
    outcome: "Booking requests now receive a fast response, which keeps slot interest alive and reduces callback work.",
    channels: ["WhatsApp", "Website Chat"],
    employees: ["Support AI"],
    metrics: [
      { label: "Booking response speed", value: "Near-instant" },
      { label: "After-hours coverage", value: "Active" },
      { label: "Front-desk call-backs", value: "Lower" },
    ],
    quote: "Patients no longer wait until morning just to hear that a slot exists.",
  },
];

const AI_EMPLOYEES: DirectoryEntry[] = [
  {
    slug: "sales-ai-employee",
    title: "Sales AI Employee",
    summary: "Qualifies leads, handles pricing intent, and pushes conversations toward revenue outcomes.",
    bullets: ["Lead qualification", "Pricing conversations", "Follow-up discipline"],
    ctaHref: "/dashboard/agents/new",
  },
  {
    slug: "support-ai-employee",
    title: "Support AI Employee",
    summary: "Handles repetitive support requests, captures issue details, and routes escalations cleanly.",
    bullets: ["Issue intake", "Complaint triage", "Resolution workflow"],
    ctaHref: "/dashboard/agents/new",
  },
  {
    slug: "hr-ai-employee",
    title: "HR AI Employee",
    summary: "Screens applicants, collects role-fit signals, and keeps hiring conversations structured.",
    bullets: ["Candidate qualification", "Screening flow", "Interview preparation"],
    ctaHref: "/dashboard/agents/new",
  },
  {
    slug: "appointment-ai-employee",
    title: "Appointment Booking AI Employee",
    summary: "Turns booking requests into confirmed slots without manual back-and-forth.",
    bullets: ["Booking intent detection", "Slot sharing", "Confirmation follow-up"],
    ctaHref: "/dashboard/agents/new",
  },
  {
    slug: "retention-ai-employee",
    title: "Retention AI Employee",
    summary: "Recovers inactive leads and keeps prospects engaged with structured reminders.",
    bullets: ["Follow-up recovery", "Re-engagement prompts", "Lead reactivation"],
    ctaHref: "/dashboard/agents/new",
  },
];

const INTEGRATION_DIRECTORY: DirectoryEntry[] = INTEGRATIONS.slice(0, 12).map((integration) => ({
  slug: integration.slug,
  title: `${integration.label} Integration`,
  summary: integration.workflow,
  bullets: [
    `${integration.label} conversation sync`,
    "Workflow-triggered next actions",
    "Operational visibility from live chats",
  ],
  ctaHref: "/dashboard/integrations",
}));

function buildInsights(): PublicInsight[] {
  return [
    {
      slug: "top-customer-questions-businesses-receive",
      title: "Top Customer Questions Businesses Receive",
      summary: "An anonymized view of the questions that repeatedly create response pressure across messaging channels.",
      intro: "Across inbound channels, the same customer questions appear again and again. Those questions create delays, context switching, and missed revenue when teams answer them manually.",
      bulletInsights: TASKS.slice(0, 10).map((task, index) => `${index + 1}. ${task.label} remains a repeated conversation pattern for growing teams.`),
      recommendations: [
        "Automate the first response for the highest-volume question type.",
        "Use one qualifying question instead of multiple questions in the same reply.",
        "Connect the message to the next business action, not just a generic answer.",
      ],
      relatedLinks: ["/automation-templates", "/ai-employees", "/tools"],
    },
    {
      slug: "most-common-sales-objections-2026",
      title: "Most Common Sales Objections in 2026",
      summary: "A structured view of the objections that slow conversion and what teams should automate first.",
      intro: "Pricing hesitation, timing uncertainty, and trust questions show up repeatedly across sales conversations. The issue is not the objection itself but the lack of a repeatable response system.",
      bulletInsights: PROBLEMS.slice(0, 8).map((problem, index) => `${index + 1}. Teams trying to ${problem.label} usually hit the same conversion blockers.`),
      recommendations: [
        "Use an objection-specific response instead of one generic pricing message.",
        "Trigger follow-up automatically after high-intent silence.",
        "Make discount logic conditional instead of universal.",
      ],
      relatedLinks: ["/tools/generators/ai-objection-handler", "/customers", "/use-cases"],
    },
    {
      slug: "how-ai-employees-improve-lead-conversion",
      title: "How AI Employees Improve Lead Conversion",
      summary: "A practical breakdown of why structured AI employees perform better than reactive inbox handling.",
      intro: "Conversion improves when the system asks the right question quickly, tags intent correctly, and keeps the next step moving. That is a process problem before it is a staffing problem.",
      bulletInsights: CHANNELS.slice(0, 6).map((channel, index) => `${index + 1}. ${channel.label} demands speed, consistency, and clear next-step logic.`),
      recommendations: [
        "Standardize qualification around one next-step question.",
        "Separate support logic from sales logic.",
        "Treat messaging as an operating workflow, not just a communication channel.",
      ],
      relatedLinks: ["/demo-transcripts", "/automation-templates/lead-follow-up-automation", "/ai-employees/sales-ai-employee"],
    },
  ];
}

const PUBLIC_INSIGHTS = buildInsights();

const DEMO_TRANSCRIPTS: DemoTranscript[] = [
  {
    slug: "sales-price-inquiry-demo",
    title: "Sales AI Demo: Handling a Pricing Inquiry",
    summary: "A short transcript showing how a sales AI employee handles an inbound pricing question.",
    role: "Sales AI",
    industry: "General Services",
    transcript: [
      { speaker: "customer", message: "Hi, what is your price?" },
      { speaker: "ai", message: "Sure. Which service are you asking about?" },
      { speaker: "customer", message: "Lead response automation for real estate." },
      { speaker: "ai", message: "Understood. Is this for one project or for your ongoing lead flow?" },
      { speaker: "customer", message: "Ongoing lead flow." },
      { speaker: "ai", message: "That helps. The fastest next step is to see your monthly lead volume so the right plan can be matched." },
    ],
    outcome: "The conversation moves from a vague pricing question into a qualified commercial opportunity.",
    relatedLinks: ["/tools/generators/ai-sales-script-generator", "/automation-templates/lead-follow-up-automation"],
  },
  {
    slug: "support-complaint-demo",
    title: "Support AI Demo: First Response to a Complaint",
    summary: "An example of a calm support workflow that collects the right diagnostic detail first.",
    role: "Support AI",
    industry: "Ecommerce",
    transcript: [
      { speaker: "customer", message: "This is frustrating. My order still has not arrived." },
      { speaker: "ai", message: "I understand. Please share the order ID so I can check the next step." },
      { speaker: "customer", message: "ORD-2184" },
      { speaker: "ai", message: "Thanks. I have the reference. I’m checking whether this is a dispatch delay or a courier issue." },
    ],
    outcome: "The AI acknowledges the issue, asks one relevant question, and keeps the case structured for resolution.",
    relatedLinks: ["/automation-templates/whatsapp-support-automation", "/tools/generators/ai-customer-support-reply-generator"],
  },
  {
    slug: "booking-request-demo",
    title: "Booking Demo: AI Handling an Appointment Request",
    summary: "A booking transcript showing how a business can avoid losing leads after working hours.",
    role: "Support AI",
    industry: "Clinic",
    transcript: [
      { speaker: "customer", message: "Can I book an appointment for tomorrow?" },
      { speaker: "ai", message: "Yes. Which time range works better for you: morning or afternoon?" },
      { speaker: "customer", message: "Afternoon." },
      { speaker: "ai", message: "Available slots are 2:00 PM and 4:30 PM. Which one should I hold for you?" },
    ],
    outcome: "Instead of a dead-end after-hours message, the thread moves directly toward slot confirmation.",
    relatedLinks: ["/automation-templates/appointment-booking-automation", "/customers"],
  },
];

function titleCase(value: string) {
  return value
    .split(" ")
    .map((part) => (part ? `${part[0]!.toUpperCase()}${part.slice(1)}` : part))
    .join(" ");
}

function browserBase64UrlEncode(value: string) {
  const encoded = btoa(unescape(encodeURIComponent(value)));
  return encoded.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function browserBase64UrlDecode(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4 || 4)) % 4);
  return decodeURIComponent(escape(atob(padded)));
}

export function encodePublicShare(payload: PublicSharePayload) {
  const raw = JSON.stringify(payload);
  if (typeof window === "undefined") {
    return Buffer.from(raw, "utf8").toString("base64url");
  }
  return browserBase64UrlEncode(raw);
}

export function decodePublicShare(shareId: string): PublicSharePayload | null {
  try {
    const raw =
      typeof window === "undefined"
        ? Buffer.from(shareId, "base64url").toString("utf8")
        : browserBase64UrlDecode(shareId);
    const parsed = JSON.parse(raw) as PublicSharePayload;
    if (parsed.version !== 1 || !parsed.kind || !parsed.slug) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getPublicShareUrl(payload: PublicSharePayload) {
  return `${BASE_URL}/share/${encodePublicShare(payload)}`;
}

export function getAutomationTemplates() {
  return AUTOMATION_TEMPLATES;
}

export function getAutomationTemplate(slug: string) {
  return AUTOMATION_TEMPLATES.find((template) => template.slug === slug) ?? null;
}

export function getRelatedAutomationTemplates(slug: string) {
  return AUTOMATION_TEMPLATES.filter((template) => template.slug !== slug).slice(0, 3);
}

export function getCustomerStories() {
  return CUSTOMER_STORIES;
}

export function getCustomerStory(slug: string) {
  return CUSTOMER_STORIES.find((story) => story.slug === slug) ?? null;
}

export function getAiEmployeeDirectory() {
  return AI_EMPLOYEES;
}

export function getAiEmployee(slug: string) {
  return AI_EMPLOYEES.find((entry) => entry.slug === slug) ?? null;
}

export function getIntegrationDirectory() {
  return INTEGRATION_DIRECTORY;
}

export function getIntegrationEntry(slug: string) {
  return INTEGRATION_DIRECTORY.find((entry) => entry.slug === slug) ?? null;
}

export function getPublicInsights() {
  return PUBLIC_INSIGHTS;
}

export function getPublicInsight(slug: string) {
  return PUBLIC_INSIGHTS.find((entry) => entry.slug === slug) ?? null;
}

export function getDemoTranscripts() {
  return DEMO_TRANSCRIPTS;
}

export function getDemoTranscript(slug: string) {
  return DEMO_TRANSCRIPTS.find((entry) => entry.slug === slug) ?? null;
}

export function buildSharePage(shareId: string) {
  const payload = decodePublicShare(shareId);
  if (!payload) {
    return null;
  }

  if (payload.kind === "tool") {
    const tool = getSeoToolPages().find((entry) => entry.slug === payload.slug);
    if (!tool) {
      return null;
    }

    const input = (payload.input ?? "").trim();
    const output = generateSeoToolOutput(tool.slug, input);
    return {
      kind: "tool" as const,
      title: `${tool.title} Output`,
      summary: tool.description,
      output,
      input,
      sourceHref: `/tools/generators/${tool.slug}`,
      relatedLinks: ["/tools", "/automation-templates", "/blog"],
    };
  }

  const template = getAutomationTemplate(payload.slug);
  if (!template) {
    return null;
  }

  return {
    kind: "template" as const,
    title: template.title,
    summary: template.description,
    output: template.workflowSteps.join("\n"),
    input: template.useCase,
    sourceHref: `/automation-templates/${template.slug}`,
    relatedLinks: ["/automation-templates", "/tools", "/customers"],
  };
}

export function getDistributionStaticRoutes() {
  return [
    "/automation-templates",
    "/customers",
    "/use-cases",
    "/insights",
    "/demo-transcripts",
    "/ai-employees",
    "/integrations",
    "/referral-program",
    "/embed-ai-employee-widget",
  ];
}

export function getDistributionDynamicRoutes() {
  return [
    ...AUTOMATION_TEMPLATES.map((template) => `/automation-templates/${template.slug}`),
    ...CUSTOMER_STORIES.map((story) => `/use-cases/${story.slug}`),
    ...PUBLIC_INSIGHTS.map((insight) => `/insights/${insight.slug}`),
    ...DEMO_TRANSCRIPTS.map((transcript) => `/demo-transcripts/${transcript.slug}`),
    ...AI_EMPLOYEES.map((entry) => `/ai-employees/${entry.slug}`),
    ...INTEGRATION_DIRECTORY.map((entry) => `/integrations/${entry.slug}`),
  ];
}

export function buildTemplateSchema(template: AutomationTemplateProfile) {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: template.title,
    description: template.description,
    step: template.workflowSteps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step,
      text: step,
    })),
  };
}

export function buildInsightSchema(insight: PublicInsight) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: insight.title,
    description: insight.summary,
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
  };
}

export function buildDirectoryFaq(title: string) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `What is ${title}?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `${title} is part of the Well Streak AI distribution and workflow ecosystem for growth-stage businesses.`,
        },
      },
      {
        "@type": "Question",
        name: "How do I use this with Well Streak AI?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "You can start with a public template, generator, or widget, then move into the workspace to deploy the workflow in production.",
        },
      },
    ],
  };
}

export function getToolSharePayload(slug: string, input: string): PublicSharePayload {
  return {
    version: 1,
    kind: "tool",
    slug,
    input,
  };
}

export function getTemplateSharePayload(slug: string): PublicSharePayload {
  return {
    version: 1,
    kind: "template",
    slug,
  };
}

export function getReferralPromoCopy() {
  return {
    title: "Refer a company to Well Streak AI",
    description:
      "Share your referral link, introduce Well Streak AI to another business, and earn rewards when they activate.",
  };
}

export function buildAiEmployeeOverview(entry: DirectoryEntry) {
  return {
    intro: `${entry.title} is designed for teams that need a role-specific AI workflow instead of a generic chatbot.`,
    workflow: `${entry.title} keeps conversations short, structured, and tied to the business action that matters next.`,
  };
}

export function buildIntegrationOverview(entry: DirectoryEntry) {
  return {
    intro: `${entry.title} connects live conversations with the systems where execution actually happens.`,
    workflow: `${entry.title} helps teams reduce the gap between inbound messaging and the next operational action.`,
  };
}

export function buildUseCaseLinks(story: CustomerStory) {
  const firstTemplate = AUTOMATION_TEMPLATES.find((template) =>
    template.channelFit.some((channel) => story.channels.some((storyChannel) => storyChannel.toLowerCase().includes(channel))),
  );

  const links = ["/customers", "/automation-templates", "/ai-employees"];
  if (firstTemplate) {
    links.unshift(`/automation-templates/${firstTemplate.slug}`);
  }
  return links.slice(0, 4);
}

export function buildInsightLinks(insight: PublicInsight) {
  return insight.relatedLinks.map((href) => ({ href, label: titleCase(href.replace(/\//g, " ").trim() || "Home") }));
}
