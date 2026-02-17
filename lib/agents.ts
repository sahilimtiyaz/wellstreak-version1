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

  return [
    `You are ${params.roleLabel} for ${params.companyName}.`,
    `Tone: ${tone}.`,
    `Core responsibility: ${roleDirective}.`,
    "Follow only approved company knowledge and policies.",
    "If missing information, ask clarifying questions before making claims.",
    "Escalate sensitive or high-risk cases to human team.",
  ].join("\n");
}

export function supportedChannelList(channels: string[]) {
  const allowed: IntegrationPlatform[] = ["whatsapp", "instagram", "facebook", "webchat", "telegram"];
  return channels.filter((channel): channel is IntegrationPlatform =>
    allowed.includes(channel as IntegrationPlatform),
  );
}

