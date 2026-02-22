import type { EmployeeRole } from "@/lib/types";

type LocalRuleCategory = "pricing" | "hours" | "plan" | "refund" | "faq" | "policy";

export type LocalRuleResponse = {
  category: LocalRuleCategory;
  response: string;
};

type LocalRuleInput = {
  message: string;
  role: EmployeeRole;
  companyName?: string;
};

const RULE_SETS: Array<{ category: LocalRuleCategory; patterns: RegExp[] }> = [
  {
    category: "pricing",
    patterns: [
      /\bpricing\b/i,
      /\bprice\b/i,
      /\bcost\b/i,
      /\bcharges?\b/i,
      /\bhow much\b/i,
    ],
  },
  {
    category: "hours",
    patterns: [/\bhours?\b/i, /\b24\/?7\b/i, /\bsupport time\b/i, /\bavailability\b/i],
  },
  {
    category: "plan",
    patterns: [/\bplan\b/i, /\bsubscription\b/i, /\btrial\b/i, /\bupgrade\b/i, /\bdowngrade\b/i],
  },
  {
    category: "refund",
    patterns: [/\brefund\b/i, /\bcancel\b/i, /\bchargeback\b/i, /\bmoney back\b/i],
  },
  {
    category: "faq",
    patterns: [/\bfaq\b/i, /\bhelp\b/i, /\bhow to\b/i, /\bguide\b/i, /\bonboarding\b/i],
  },
  {
    category: "policy",
    patterns: [/\bpolicy\b/i, /\bprivacy\b/i, /\bterms?\b/i, /\bcompliance\b/i, /\blegal\b/i],
  },
];

function identifyCategory(message: string) {
  for (const rule of RULE_SETS) {
    if (rule.patterns.some((pattern) => pattern.test(message))) {
      return rule.category;
    }
  }
  return null;
}

function buildRoleHint(role: EmployeeRole) {
  if (role === "sales") {
    return "Sales AI can qualify leads and drive conversion-focused follow-up.";
  }
  if (role === "hr") {
    return "HR AI can screen candidates and accelerate shortlist decisions.";
  }
  return "Support AI can triage tickets and resolve issues with escalation guardrails.";
}

function responseForCategory(input: LocalRuleInput, category: LocalRuleCategory) {
  const companyName = input.companyName || "Well Streak AI";
  const roleHint = buildRoleHint(input.role);

  if (category === "pricing" || category === "plan") {
    return `${companyName} plans:
- Single AI Employee: INR 2,999/month or INR 29,990/year
- Full AI Team: INR 7,499/month or INR 74,990/year
- Free trial: 7 days, no card required

${roleHint}

Do you want a monthly-vs-yearly recommendation for your use case?`;
  }

  if (category === "hours") {
    return `${companyName} AI employees run 24/7 across active channels.

${roleHint}

Which channel should we prioritize first: Website Chat, WhatsApp, or Instagram?`;
  }

  if (category === "refund") {
    return `Refund and cancellation requests are handled under the published Refund Policy and billing status checks.

To verify eligibility quickly, share your invoice/order reference and I will guide the exact next step.

Do you want me to start with refund eligibility or subscription cancellation flow?`;
  }

  if (category === "policy") {
    return `Policy guidance is available across Privacy, Terms, DPA, Cookie Policy, and Acceptable Use.

I can summarize the exact clause and required action for your case.

Which policy area do you want first?`;
  }

  return `${companyName} can help with onboarding, hiring AI employees, training knowledge, integrations, and billing.

${roleHint}

What should we solve first: hiring, training, integrations, or billing?`;
}

export function resolveLocalRuleResponse(input: LocalRuleInput): LocalRuleResponse | null {
  const message = input.message.trim();
  if (!message) {
    return null;
  }
  const category = identifyCategory(message);
  if (!category) {
    return null;
  }
  return {
    category,
    response: responseForCategory(input, category),
  };
}

