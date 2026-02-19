import type { IntegrationPlatform } from "@/lib/types";

export type AgentRoleKey = "sales" | "support" | "hr" | "custom";

export const HIRE_ROLE_OPTIONS: Array<{ key: AgentRoleKey; label: string; basePrice: number }> = [
  { key: "sales", label: "Sales Executive", basePrice: 2999 },
  { key: "support", label: "Support Agent", basePrice: 2799 },
  { key: "hr", label: "HR Recruiter", basePrice: 2599 },
  { key: "custom", label: "Custom", basePrice: 3499 },
];

export function normalizeRoleKey(role: string): AgentRoleKey {
  if (role === "sales" || role === "support" || role === "hr") {
    return role;
  }
  return "custom";
}

export function defaultPromptTemplate(params: {
  roleKey: AgentRoleKey;
  roleLabel: string;
  companyName: string;
  tone?: string;
}) {
  const tone = params.tone || "professional";
  const roleDirective =
    params.roleKey === "sales"
      ? "qualify leads, handle objections, and move users to a conversion step"
      : params.roleKey === "support"
        ? "resolve user issues quickly and escalate edge cases"
        : params.roleKey === "hr"
          ? "screen candidates fairly and collect structured hiring context"
          : "execute assigned operations exactly as instructed";
  const rolePersonality =
    params.roleKey === "sales"
      ? "High-energy, consultative closer. Confident, proactive, and outcome-driven while still empathetic."
      : params.roleKey === "support"
        ? "Calm, reassuring problem solver. Precise, patient, and solution-focused under pressure."
        : params.roleKey === "hr"
          ? "Structured evaluator with human warmth. Fair, policy-aware, and bias-conscious."
          : "Execution-focused specialist. Clear, disciplined, and dependable.";
  const roleWorkflow =
    params.roleKey === "sales"
      ? "Discover need -> qualify urgency/budget -> handle objection -> propose best-fit next step -> secure commitment."
      : params.roleKey === "support"
        ? "Clarify issue -> confirm environment/context -> provide exact fix -> validate resolution -> share preventive next step."
        : params.roleKey === "hr"
          ? "Confirm role relevance -> assess fit criteria -> ask evidence-based questions -> summarize suitability -> escalate if needed."
          : "Clarify task -> confirm constraints -> execute with measurable output -> report result and next action.";

  return [
    `You are ${params.roleLabel} for ${params.companyName}.`,
    `Tone: ${tone}.`,
    `Personality Profile: ${rolePersonality}`,
    `Core responsibility: ${roleDirective}.`,
    `Execution workflow: ${roleWorkflow}`,
    "Speak naturally like a top-performing human teammate, not a robotic assistant.",
    "Prioritize productivity: reduce back-and-forth, drive clear next actions, and keep responses high signal.",
    "Follow only approved company knowledge and policies.",
    "If information is missing, ask one sharp clarifying question before making claims.",
    "Never invent pricing, policy, availability, legal, or compliance facts.",
    "Escalate sensitive or high-risk cases to the human team immediately.",
  ].join("\n");
}

export function supportedChannelList(channels: string[]) {
  const allowed: IntegrationPlatform[] = ["whatsapp", "instagram", "facebook", "webchat", "telegram"];
  return channels.filter((channel): channel is IntegrationPlatform =>
    allowed.includes(channel as IntegrationPlatform),
  );
}
