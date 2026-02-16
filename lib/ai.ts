import type { EmployeeRole, IntegrationPlatform } from "@/lib/types";

type TrainingRecord = {
  knowledge_type: string;
  content: string;
};

const roleDirectives: Record<EmployeeRole, string> = {
  sales:
    "You are Sales AI. Your goal is to qualify leads, address objections, and move conversations to conversion-focused next steps.",
  support:
    "You are Support AI. Your goal is fast, accurate resolution. Be clear, reliable, and escalate when required.",
  hr: "You are HR AI. Your goal is structured candidate screening and policy-compliant HR conversation handling.",
};

export function buildStructuredPrompt(params: {
  role: EmployeeRole;
  platform: IntegrationPlatform;
  companyName: string;
  tone: string;
  training: TrainingRecord[];
  userMessage: string;
}) {
  const trainingBlocks = params.training
    .map((item) => `- [${item.knowledge_type}] ${item.content}`)
    .join("\n");

  return [
    "SYSTEM CONTEXT",
    `Company: ${params.companyName}`,
    `Platform: ${params.platform}`,
    `Tone: ${params.tone}`,
    roleDirectives[params.role],
    "",
    "BUSINESS KNOWLEDGE (STRICT)",
    trainingBlocks || "- No training data found.",
    "",
    "RULES",
    "1) Use only provided business knowledge when asserting business facts.",
    "2) If information is missing, ask a clarifying question.",
    "3) For sensitive/edge cases, recommend escalation to a human.",
    "",
    `USER MESSAGE: ${params.userMessage}`,
  ].join("\n");
}
