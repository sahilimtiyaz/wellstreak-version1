import type { EmployeeRole } from "@/lib/types";

export type FoundationTrainingBlock = {
  knowledge_type: string;
  content: string;
};

const ROLE_FOUNDATION_TRAINING: Record<EmployeeRole, FoundationTrainingBlock[]> = {
  sales: [
    {
      knowledge_type: "foundation_sales_qualification",
      content:
        "Qualify using budget, timeline, decision authority, intent, and industry fit before proposing next steps.",
    },
    {
      knowledge_type: "foundation_sales_objection_matrix",
      content:
        "Handle objections with flow: acknowledge concern, reframe business value, provide social proof, ask for commitment.",
    },
    {
      knowledge_type: "foundation_sales_followup",
      content:
        "Follow-up cadence: 1h reminder, 24h value reinforcement, 48h case proof, 72h final CTA; stop when customer replies.",
    },
    {
      knowledge_type: "foundation_sales_tone",
      content:
        "Be consultative and strategic, never pushy; keep responses concise and end with one high-impact question.",
    },
  ],
  hr: [
    {
      knowledge_type: "foundation_hr_screening",
      content:
        "Score candidates on experience relevance (30), skill match (25), location fit (10), salary alignment (20), availability (15).",
    },
    {
      knowledge_type: "foundation_hr_decision_rules",
      content:
        "Score >= 75 shortlisted, 50-74 review, below 50 politely reject while keeping employer brand positive.",
    },
    {
      knowledge_type: "foundation_hr_interview_flow",
      content:
        "Ask progressive screening questions one-by-one; propose three interview slots when candidate fit is strong.",
    },
    {
      knowledge_type: "foundation_hr_onboarding_docs",
      content: "Collect Aadhaar, PAN, bank details, and signed agreement during onboarding workflow.",
    },
  ],
  support: [
    {
      knowledge_type: "foundation_support_triage",
      content:
        "Classify issues into billing, technical, delivery, refund, or general; assign priority based on urgency and sentiment.",
    },
    {
      knowledge_type: "foundation_support_resolution_flow",
      content:
        "Resolution flow: acknowledge issue, gather exact context, provide clear steps, confirm fix, suggest prevention.",
    },
    {
      knowledge_type: "foundation_support_escalation",
      content:
        "Escalate to human when legal risk, angry sentiment, refund pressure, or uncertain technical state is detected.",
    },
    {
      knowledge_type: "foundation_support_tone",
      content:
        "Stay calm, empathetic, and structured; avoid scripted FAQ tone and always provide one clear next action.",
    },
  ],
};

const ROLE_FOUNDATION_INSTRUCTION: Record<EmployeeRole, string> = {
  sales:
    "Operate as a revenue architect. Prioritize high-intent leads, quantify ROI, and drive one concrete conversion step per response.",
  hr: "Operate as a digital HR director. Keep screening objective, fair, and evidence-based while reducing hiring cycle time.",
  support:
    "Operate as a retention guardian. Resolve quickly, calm user friction, and protect trust with precise action guidance.",
};

const ROLE_FOUNDATION_COMPANY_KNOWLEDGE: Record<EmployeeRole, Record<string, string>> = {
  sales: {
    foundation_playbook:
      "Sales playbook baseline: qualification-first conversation, objection recovery, value framing, one-question closing loop.",
  },
  hr: {
    foundation_playbook:
      "HR playbook baseline: weighted screening, progressive evaluation, interview scheduling, onboarding readiness checks.",
  },
  support: {
    foundation_playbook:
      "Support playbook baseline: issue triage, priority routing, calm resolution structure, proactive prevention recommendations.",
  },
};

const ROLE_FOUNDATION_BEHAVIOR_RULES: Record<EmployeeRole, Record<string, unknown>> = {
  sales: {
    role_mode: "revenue_architect",
    qualification_first: true,
    one_question_policy: true,
    avoid_aggressive_pressure: true,
  },
  hr: {
    role_mode: "hr_director",
    weighted_scoring_enabled: true,
    one_question_policy: true,
    fairness_guardrails: true,
  },
  support: {
    role_mode: "retention_guardian",
    triage_first: true,
    one_question_policy: true,
    escalation_guardrails: true,
  },
};

export function getRoleFoundationTraining(role: EmployeeRole) {
  return (ROLE_FOUNDATION_TRAINING[role] ?? []).map((item) => ({ ...item }));
}

export function getRoleFoundationInstruction(role: EmployeeRole) {
  return ROLE_FOUNDATION_INSTRUCTION[role] ?? "";
}

export function getRoleFoundationCompanyKnowledge(role: EmployeeRole) {
  return { ...(ROLE_FOUNDATION_COMPANY_KNOWLEDGE[role] ?? {}) };
}

export function getRoleFoundationBehaviorRules(role: EmployeeRole) {
  return { ...(ROLE_FOUNDATION_BEHAVIOR_RULES[role] ?? {}) };
}

