import { fail, ok } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest } from "@/lib/security";

type AssistantPayload = {
  message?: string;
  path?: string;
};

type KnowledgeItem = {
  key: string;
  patterns: RegExp[];
  answer: string;
};

const knowledgeBase: KnowledgeItem[] = [
  {
    key: "facebook-instagram-integration",
    patterns: [/facebook/i, /instagram/i, /oauth/i, /callback/i, /meta/i],
    answer:
      "For Facebook/Instagram integration: go to Dashboard > Integrations, click Connect, complete OAuth, and confirm Connected status. In Meta app settings, keep redirect URI exactly as https://wellstreakai.com/api/integrations/oauth/callback and webhook callback as https://wellstreakai.com/api/integrations/webhook with matching verify token.",
  },
  {
    key: "whatsapp-integration",
    patterns: [/whatsapp/i, /phone number id/i, /cloud api/i],
    answer:
      "For WhatsApp: open Dashboard > Integrations, paste Cloud API token and Phone Number ID, click Test Connection, then verify Connected status. Ensure webhook callback URL is configured and token matches your Vercel environment value.",
  },
  {
    key: "login-signup",
    patterns: [/login/i, /signup/i, /sign in/i, /sign up/i, /auth/i],
    answer:
      "For login/signup issues: verify Supabase Auth provider settings, Site URL, and callback URLs. Existing users should login and go directly to dashboard; new users complete onboarding once, then workspace data should be saved in users/companies tables.",
  },
  {
    key: "company-workspace",
    patterns: [/company not found/i, /workspace/i, /create workspace/i],
    answer:
      "If workspace errors appear, verify user row exists in public.users with company_id linked, and company row exists in public.companies. The platform requires valid company + subscription records before protected actions.",
  },
  {
    key: "trial-billing",
    patterns: [/trial/i, /billing/i, /payment/i, /razorpay/i, /plan/i],
    answer:
      "Trial and billing are managed in Dashboard > Billing. Trial is one-time and time-bound; expired or inactive subscriptions can lock premium actions. Use billing history and plan status there to validate current access.",
  },
  {
    key: "agents-training",
    patterns: [/agent/i, /employee/i, /train/i, /knowledge/i, /context/i],
    answer:
      "To deploy AI employees: hire from Dashboard > Agents, train with company knowledge/FAQs/instructions, run tests, then connect channels. If context resolution fails, ensure training profiles and knowledge assets are saved for that agent.",
  },
  {
    key: "meta-review",
    patterns: [/review/i, /permission/i, /pages_show_list/i, /instagram_manage_messages/i],
    answer:
      "For Meta review readiness, use /meta-review and /meta-demo pages. Keep only permissions you can demonstrate end-to-end in screencast and provide exact reproduction steps for OAuth + messaging + webhook verification.",
  },
];

function getFallbackReply(message: string) {
  const normalized = message.trim();
  for (const item of knowledgeBase) {
    if (item.patterns.some((pattern) => pattern.test(normalized))) {
      return item.answer;
    }
  }

  return "I can help with integrations, login/signup, workspace errors, trial/billing, agent training, and Meta review. Tell me the exact error text or page where you are stuck, and I will provide step-by-step resolution.";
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
    return {
      reply: getFallbackReply(message),
      source: "local-kb",
    };
  }

  const knowledgeSnapshot = knowledgeBase.map((item) => `- ${item.key}: ${item.answer}`).join("\n");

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
                  "You are Well Streak AI Support Employee.",
                  "Solve platform, onboarding, integration, billing, agent training, and Meta review issues clearly.",
                  "Give direct actionable steps and never fabricate platform capabilities.",
                  "If unsure, request exact error message and current page URL.",
                  "Keep answer concise, technical, and professional.",
                  "",
                  "Well Streak support knowledge:",
                  knowledgeSnapshot,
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
      return {
        reply: getFallbackReply(message),
        source: "local-kb",
      };
    }

    const payload = (await response.json()) as unknown;
    const text = extractOpenAiText(payload);
    if (!text) {
      return {
        reply: getFallbackReply(message),
        source: "local-kb",
      };
    }

    return {
      reply: text,
      source: "openai",
    };
  } catch {
    return {
      reply: getFallbackReply(message),
      source: "local-kb",
    };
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
  });
}

