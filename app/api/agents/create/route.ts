import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { HIRE_ROLE_OPTIONS, defaultPromptTemplate, normalizeRoleKey, supportedChannelList } from "@/lib/agents";
import {
  getRoleFoundationBehaviorRules,
  getRoleFoundationCompanyKnowledge,
  getRoleFoundationInstruction,
  getRoleFoundationTraining,
} from "@/lib/employee-foundation";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import { enforceTrialAgentLimits } from "@/lib/trial-limits";

type CreateAgentPayload = {
  roleKey: string;
  roleLabel: string;
  displayName: string;
  tone?: string;
  channels: string[];
  monthlyPrice?: number;
};

const CHANNEL_ADDON_FEE = 499;
const INCLUDED_CHANNELS = 2;

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`agents:create:${scope.companyId}`, 40, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json()) as CreateAgentPayload;
  if (!body.displayName || !body.roleLabel || !body.roleKey) {
    return fail("displayName, roleLabel, and roleKey are required.", 400);
  }

  const { data: company } = await supabaseServer
    .from("companies")
    .select("id, company_name, name")
    .eq("id", scope.companyId)
    .maybeSingle();

  const companyName =
    (typeof company?.company_name === "string" ? company.company_name : null) ??
    (typeof company?.name === "string" ? company.name : null) ??
    "Well Streak Workspace";

  const roleKey = normalizeRoleKey(body.roleKey);
  const channels = supportedChannelList(body.channels ?? []);
  const tone = body.tone || "professional";
  const basePrice = HIRE_ROLE_OPTIONS.find((item) => item.key === roleKey)?.basePrice ?? 2999;
  const paidChannels = Math.max(channels.length - INCLUDED_CHANNELS, 0);
  const monthlyPrice = basePrice + paidChannels * CHANNEL_ADDON_FEE;

  const trialLimits = await enforceTrialAgentLimits({
    companyId: scope.companyId,
    requestedChannels: channels.length,
  });
  if (!trialLimits.ok) {
    return fail(trialLimits.message ?? "Trial limit reached.", trialLimits.status ?? 403);
  }

  const systemPrompt = defaultPromptTemplate({
    roleKey,
    roleLabel: body.roleLabel,
    companyName,
    tone,
  });
  const defaultBehaviorRules = {
    productivity_mode: "high",
    human_like_style: true,
    response_framework: ["answer", "reason", "next_step"],
    escalation_policy: "escalate_sensitive_or_uncertain_cases",
    manager_memories: [],
    ...(roleKey === "sales" || roleKey === "support" || roleKey === "hr"
      ? getRoleFoundationBehaviorRules(roleKey)
      : {}),
  };

  const { data: agent, error: agentError } = await supabaseServer
    .from("ai_agents")
    .insert({
      company_id: scope.companyId,
      role_key: roleKey,
      role_label: body.roleLabel,
      display_name: body.displayName,
      monthly_price: monthlyPrice,
      tone,
      system_prompt: systemPrompt,
      behavior_rules: defaultBehaviorRules,
      created_by: scope.userId ?? null,
      status: "online",
      is_active: true,
    })
    .select("*")
    .single();

  if (agentError || !agent) {
    return fail("Failed to create AI agent. Run enterprise migration first.", 500, agentError?.message);
  }

  if (channels.length > 0) {
    const channelRows = channels.map((channel) => ({
      company_id: scope.companyId,
      agent_id: agent.id,
      platform: channel,
      is_active: true,
    }));

    const { error: channelsError } = await supabaseServer.from("agent_channels").insert(channelRows);
    if (channelsError) {
      return fail("Agent created but failed to assign channels.", 500, channelsError.message);
    }
  }

  // Keep compatibility with existing message engine for core roles.
  if (roleKey === "sales" || roleKey === "support" || roleKey === "hr") {
    const foundationTraining = getRoleFoundationTraining(roleKey);
    const employeeInsert = await supabaseServer
      .from("employees")
      .insert({
      company_id: scope.companyId,
      role: roleKey,
      tone,
      is_active: true,
      allowed_actions: [],
      escalation_rules: [],
      platform_behavior_rules: channels,
      })
      .select("id")
      .single();

    if (employeeInsert.data?.id && foundationTraining.length > 0) {
      await supabaseServer.from("employee_training").insert(
        foundationTraining.map((item) => ({
          employee_id: employeeInsert.data?.id as string,
          knowledge_type: item.knowledge_type,
          content: item.content,
        })),
      );
    }
  }

  await supabaseServer.from("agent_training_profiles").upsert(
    {
      company_id: scope.companyId,
      agent_id: agent.id,
      company_knowledge:
        roleKey === "sales" || roleKey === "support" || roleKey === "hr"
          ? getRoleFoundationCompanyKnowledge(roleKey)
          : {},
      faqs: [],
      uploaded_knowledge: [],
      instruction:
        roleKey === "sales" || roleKey === "support" || roleKey === "hr"
          ? getRoleFoundationInstruction(roleKey)
          : "",
      system_prompt: systemPrompt,
      behavior_rules: defaultBehaviorRules,
    },
    { onConflict: "agent_id" },
  );

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "agent_hired",
    resource: "ai_agents",
      details: {
        agentId: agent.id,
        roleKey,
        channels,
        monthlyPrice,
      },
  });

  return ok(
    {
      id: agent.id,
      displayName: agent.display_name,
      roleLabel: agent.role_label,
      roleKey: agent.role_key,
      monthlyPrice: agent.monthly_price,
      channels,
      systemPrompt,
    },
    201,
  );
}

