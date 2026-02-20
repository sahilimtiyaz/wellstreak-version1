import { fail, ok } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest } from "@/lib/security";

type AssistantPayload = {
  message?: string;
  path?: string;
};

type TrainingModule = {
  title: string;
  outcome: string;
  steps: string[];
};

type GuideTrack = {
  key: string;
  patterns: RegExp[];
  title: string;
  goal: string;
  steps: string[];
  links: string[];
  diagnostics?: string[];
};

const guideTracks: GuideTrack[] = [
  {
    key: "platform-onboarding",
    patterns: [/guide/i, /start/i, /getting started/i, /onboard/i, /how to use/i, /new user/i],
    title: "Platform Onboarding Guide",
    goal: "Go from account creation to a fully active AI employee setup.",
    steps: [
      "Complete signup/login and create your workspace if prompted.",
      "Go to Dashboard > Agents and hire your first AI employee.",
      "Open the agent training screen and add company knowledge, FAQs, and behavior rules.",
      "Use training test/chat to validate response quality before going live.",
      "Open Dashboard > Integrations and connect your required channels.",
      "Open Dashboard > Billing to confirm trial countdown and plan status.",
    ],
    links: ["/signup", "/login", "/dashboard", "/dashboard/agents/new", "/dashboard/integrations", "/dashboard/billing"],
  },
  {
    key: "employee-hire-train",
    patterns: [/hire/i, /employee/i, /agent/i, /train/i, /knowledge/i, /faq/i, /instruction/i, /context/i],
    title: "Hire and Train AI Employee",
    goal: "Create an employee that sounds human and follows your company rules.",
    steps: [
      "Go to Dashboard > Agents > New and choose role + channels.",
      "Submit hire flow and open Train Employee.",
      "Fill company knowledge, products/services, pricing logic, and policies.",
      "Add FAQs and objection-handling examples for better outcomes.",
      "Set instruction/tone and test with real user scenarios.",
      "Activate and monitor conversations in dashboard analytics.",
    ],
    links: ["/dashboard/agents/new", "/dashboard/agents/train", "/dashboard/analytics"],
    diagnostics: [
      "If you see 'Failed to resolve AI context', confirm training profile and knowledge assets were saved for that agent.",
      "If answers are generic, add more structured examples in FAQs and instruction fields.",
    ],
  },
  {
    key: "facebook-instagram-integration",
    patterns: [/facebook/i, /instagram/i, /oauth/i, /meta/i, /pages_show_list/i, /callback/i],
    title: "Facebook + Instagram Integration",
    goal: "Connect Meta channels and validate them for live routing.",
    steps: [
      "Go to Dashboard > Integrations and click Connect for Facebook or Instagram.",
      "Complete OAuth authorization and return to integrations page.",
      "Confirm connection status shows Connected.",
      "Verify Meta redirect URI exactly matches https://wellstreakai.com/api/integrations/oauth/callback.",
      "Set webhook callback to https://wellstreakai.com/api/integrations/webhook and verify token match.",
    ],
    links: ["/dashboard/integrations", "/meta-review", "/meta-demo"],
    diagnostics: [
      "If callback/token validation fails, check WHATSAPP_VERIFY_TOKEN and META_WEBHOOK_VERIFY_TOKEN in deployed environment.",
      "If OAuth fails, verify app mode, required permissions, and reviewer/tester role in Meta app.",
    ],
  },
  {
    key: "whatsapp-integration",
    patterns: [/whatsapp/i, /phone number id/i, /cloud api/i, /webhook/i],
    title: "WhatsApp Integration Setup",
    goal: "Connect WhatsApp Cloud API and validate message readiness.",
    steps: [
      "Open Dashboard > Integrations > WhatsApp.",
      "Paste Cloud API token and Phone Number ID, then click Test Connection.",
      "Confirm status changes to Connected.",
      "Configure webhook callback URL and verify token.",
      "Run a test conversation using chat console/channel flow.",
    ],
    links: ["/dashboard/integrations", "/chat"],
    diagnostics: [
      "If test fails, verify token validity and correct phone number ID.",
      "If webhook verify fails, callback URL or verify token value mismatch is likely.",
    ],
  },
  {
    key: "login-signup",
    patterns: [/login/i, /signup/i, /sign in/i, /sign up/i, /auth/i, /google login/i, /facebook login/i],
    title: "Login and Signup Recovery",
    goal: "Restore access and route users correctly to onboarding or dashboard.",
    steps: [
      "Confirm login URL is https://wellstreakai.com/login.",
      "Complete auth and wait for workspace bootstrap to finish.",
      "Existing users should be routed to dashboard; new users continue onboarding.",
      "If profile creation fails, verify users table sync from auth users.",
      "If workspace creation fails, verify companies and onboarding_profiles schema.",
    ],
    links: ["/login", "/signup", "/auth/health"],
    diagnostics: [
      "Unsupported provider means the auth provider is disabled in the active Supabase project.",
      "Invalid request origin means domain/env mismatch in deployed environment.",
    ],
  },
  {
    key: "workspace-company",
    patterns: [/company not found/i, /workspace/i, /create workspace/i, /company details/i],
    title: "Workspace and Company Data Repair",
    goal: "Fix company/profile linkage issues that block platform actions.",
    steps: [
      "Ensure authenticated user exists in public.users.",
      "Ensure user row has company_id linked to a valid company.",
      "Ensure subscription row exists for the company.",
      "Retry onboarding/company bootstrap and confirm dashboard access.",
    ],
    links: ["/signup", "/dashboard", "/dashboard/settings"],
    diagnostics: [
      "If chat returns company not found, company_id linkage or wrong Supabase project keys are common causes.",
    ],
  },
  {
    key: "trial-billing",
    patterns: [/trial/i, /billing/i, /payment/i, /razorpay/i, /plan/i, /invoice/i],
    title: "Trial and Billing Guide",
    goal: "Understand plan state, countdown, and payment activation.",
    steps: [
      "Open Dashboard > Billing to view current plan and days remaining.",
      "Start trial only once for first-time workspace if eligible.",
      "When trial expires, activate paid plan to unlock restricted features.",
      "Use billing history/invoices for payment verification.",
    ],
    links: ["/dashboard/billing"],
    diagnostics: [
      "If features lock unexpectedly, check subscription status for expired/cancelled/past_due.",
    ],
  },
  {
    key: "meta-review",
    patterns: [/review/i, /permission/i, /pages_show_list/i, /instagram_manage_messages/i, /app review/i],
    title: "Meta App Review Guide",
    goal: "Prepare compliant submission with reproducible reviewer flow.",
    steps: [
      "Keep only permissions you can demonstrate end-to-end.",
      "Record screencast for OAuth, webhook verify, and messaging test flow.",
      "Provide reviewer credentials and exact test instructions.",
      "Use /meta-review and /meta-demo as reviewer landing pages.",
    ],
    links: ["/meta-review", "/meta-demo"],
  },
];

const trainingModules: TrainingModule[] = [
  {
    title: "Module 1: Platform Foundation",
    outcome: "User understands account flow, workspace setup, and dashboard navigation.",
    steps: [
      "Complete signup/login and verify you are routed to Dashboard.",
      "Confirm company profile and subscription/trial status are visible.",
      "Review dashboard cards: employees, conversations, leads, and integrations.",
    ],
  },
  {
    title: "Module 2: Hire Your First AI Employee",
    outcome: "User creates one role-based AI employee with correct channel strategy.",
    steps: [
      "Open Dashboard > Agents > New.",
      "Pick role (Sales, Support, HR, or Custom) and assign display name.",
      "Select channels based on your plan and submit hiring flow.",
    ],
  },
  {
    title: "Module 3: Train Employee Brain and Personality",
    outcome: "Employee responds like a trained team member, not a generic bot.",
    steps: [
      "Add company context, product/service details, pricing, and policies.",
      "Add FAQs and objection handling examples with ideal responses.",
      "Set behavior instruction, tone, and escalation boundaries.",
      "Save training profile and confirm no context resolution errors.",
    ],
  },
  {
    title: "Module 4: QA and Go-Live",
    outcome: "Employee is validated before production deployment.",
    steps: [
      "Run test chats for common and edge-case scenarios.",
      "Evaluate quality: accuracy, tone, escalation behavior, and response speed.",
      "Connect integrations and run real channel test messages.",
      "Monitor analytics and iterate weekly with updated training data.",
    ],
  },
];

const pageHints: Array<{ pattern: RegExp; hint: string }> = [
  {
    pattern: /^\/dashboard\/integrations/i,
    hint: "You are on Integrations. Best next step: connect channels, verify callback/token setup, then confirm Connected status.",
  },
  {
    pattern: /^\/dashboard\/agents\/new/i,
    hint: "You are on Hire Employee. Choose role, channels, and create the agent before moving to training.",
  },
  {
    pattern: /^\/dashboard\/agents\/train/i,
    hint: "You are on training flow. Add company knowledge, FAQs, and instruction blocks, then run scenario tests.",
  },
  {
    pattern: /^\/dashboard\/billing/i,
    hint: "You are on Billing. Check trial countdown, plan status, and invoice records here.",
  },
  {
    pattern: /^\/login|^\/signup/i,
    hint: "You are on auth flow. Complete authentication first, then continue onboarding or dashboard routing.",
  },
];

function findPathHint(path: string | null) {
  if (!path) {
    return null;
  }

  for (const entry of pageHints) {
    if (entry.pattern.test(path)) {
      return entry.hint;
    }
  }

  return null;
}

function isTrainingIntent(message: string) {
  return /(train me|teach me|platform training|guide me|how to use|support employee|help me learn|onboard me)/i.test(message);
}

function buildTrainingProgram(path: string | null) {
  const pathHint = findPathHint(path);
  const modules = trainingModules
    .map((module, moduleIndex) => {
      const steps = module.steps.map((step, stepIndex) => `${moduleIndex + 1}.${stepIndex + 1} ${step}`).join("\n");
      return `${module.title}\nOutcome: ${module.outcome}\n${steps}`;
    })
    .join("\n\n");

  return [
    "Well Streak AI Guide Training Program",
    "Goal: train your team to deploy high-performing AI employees step-by-step.",
    "",
    modules,
    "",
    "Recommended execution order:",
    "1. Complete Module 1 fully.",
    "2. Hire one employee and finish Module 2.",
    "3. Train deeply using Module 3 before integrations.",
    "4. Validate quality with Module 4 and then go live.",
    "",
    "If you share your current page + exact blocker, I will give a tailored action list.",
    pathHint ? `Current Page Tip:\n- ${pathHint}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function pickGuideTrack(message: string, path: string | null) {
  const normalized = message.trim();
  for (const track of guideTracks) {
    if (track.patterns.some((pattern) => pattern.test(normalized))) {
      return track;
    }
  }

  if (path?.startsWith("/dashboard/integrations")) {
    return guideTracks.find((track) => track.key === "facebook-instagram-integration") ?? null;
  }

  if (path?.startsWith("/dashboard/agents")) {
    return guideTracks.find((track) => track.key === "employee-hire-train") ?? null;
  }

  if (path?.startsWith("/dashboard/billing")) {
    return guideTracks.find((track) => track.key === "trial-billing") ?? null;
  }

  if (path?.startsWith("/login") || path?.startsWith("/signup")) {
    return guideTracks.find((track) => track.key === "login-signup") ?? null;
  }

  return null;
}

function formatGuideReply(track: GuideTrack, path: string | null) {
  const pathHint = findPathHint(path);
  const steps = track.steps.map((step, index) => `${index + 1}. ${step}`).join("\n");
  const links = track.links.map((link) => `- ${link}`).join("\n");
  const diagnostics = (track.diagnostics ?? []).map((item) => `- ${item}`).join("\n");

  return [
    `${track.title}`,
    `Goal: ${track.goal}`,
    "",
    "Action Plan:",
    steps,
    "",
    "Useful Pages:",
    links,
    diagnostics ? `\nTroubleshooting:\n${diagnostics}` : "",
    pathHint ? `\nCurrent Page Tip:\n- ${pathHint}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

function buildGeneralReply(path: string | null) {
  const pathHint = findPathHint(path);

  return [
    "Well Streak AI Guide is ready.",
    "I can train you on: onboarding, hire/train employee, integrations, billing/trial, Meta review, and error recovery.",
    "",
    "Quick start flow:",
    "1. Create/login workspace.",
    "2. Hire first AI employee.",
    "3. Train with company knowledge + FAQs.",
    "4. Connect channels and test.",
    "5. Monitor in dashboard analytics and billing.",
    pathHint ? `\nCurrent Page Tip:\n- ${pathHint}` : "",
    "\nTell me your exact issue or send the error text to get a precise fix.",
  ]
    .filter(Boolean)
    .join("\n");
}

function resolveLocalReply(message: string, path: string | null) {
  if (isTrainingIntent(message)) {
    return {
      reply: buildTrainingProgram(path),
      source: "trained-guide-local",
      trackKey: "training-program",
    };
  }

  const track = pickGuideTrack(message, path);
  if (track) {
    return {
      reply: formatGuideReply(track, path),
      source: "trained-guide-local",
      trackKey: track.key,
    };
  }

  return {
    reply: buildGeneralReply(path),
    source: "trained-guide-local",
    trackKey: null,
  };
}

function extractOpenAiText(payload: unknown) {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const typed = payload as {
    output_text?: string;
    output?: Array<{
      content?: Array<{ type?: string; text?: string }>;
    }>;
  };

  if (typeof typed.output_text === "string" && typed.output_text.trim()) {
    return typed.output_text.trim();
  }

  const blocks = typed.output ?? [];
  const collected = blocks
    .flatMap((block) => block.content ?? [])
    .filter((content) => content.type === "text" && typeof content.text === "string")
    .map((content) => (content.text ?? "").trim())
    .filter(Boolean);

  if (!collected.length) {
    return null;
  }

  return collected.join("\n");
}

async function resolveSupportReply(message: string, path: string | null) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return resolveLocalReply(message, path);
  }

  const knowledgeSnapshot = guideTracks
    .map((item) => {
      const steps = item.steps.map((step, index) => `${index + 1}) ${step}`).join(" | ");
      return `- ${item.key}: ${item.goal}. Steps: ${steps}`;
    })
    .join("\n");

  const pageHint = findPathHint(path);

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.2,
        max_output_tokens: 420,
        input: [
          {
            role: "system",
            content: [
              {
                type: "text",
                text: [
                  "You are Well Streak AI Guide, a trained platform support employee for end users.",
                  "You train users how to use the platform and resolve issues with precise actionable steps.",
                  "Default behavior: teach with structured modules, then give exact fix steps for blockers.",
                  "When user asks for training, produce a practical program (foundation > hire > train > test > deploy).",
                  "Maintain a premium enterprise assistant tone: clear, direct, and trustworthy.",
                  "Always provide a clear plan with numbered steps, and mention exact platform pages when relevant.",
                  "Never fabricate capabilities. If data is missing, ask for exact error text and current page.",
                  "Keep language professional, concise, and implementation-oriented.",
                  "",
                  "Available guide tracks: onboarding, employee hire/train, integrations, auth recovery, workspace repair, billing, Meta review.",
                  "Use this knowledge as source of truth:",
                  knowledgeSnapshot,
                  pageHint ? `Current path hint: ${pageHint}` : "",
                ].join("\n"),
              },
            ],
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Current path: ${path ?? "unknown"}\nUser issue: ${message}`,
              },
            ],
          },
        ],
      }),
    });

    if (!response.ok) {
      return resolveLocalReply(message, path);
    }

    const payload = (await response.json()) as unknown;
    const text = extractOpenAiText(payload);
    if (!text) {
      return resolveLocalReply(message, path);
    }

    const matched = pickGuideTrack(message, path);

    return {
      reply: text,
      source: "trained-guide-openai",
      trackKey: matched?.key ?? null,
    };
  } catch {
    return resolveLocalReply(message, path);
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  const limiter = checkRateLimit(`support:assistant:${ip}`, 50, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json().catch(() => ({}))) as AssistantPayload;
  const message = (body.message ?? "").trim();
  if (!message) {
    return fail("message is required.", 400);
  }

  const result = await resolveSupportReply(message, body.path ?? null);

  return ok({
    reply: result.reply,
    source: result.source,
    trackKey: "trackKey" in result ? result.trackKey : null,
  });
}
