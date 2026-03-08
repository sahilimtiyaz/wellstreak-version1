import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { routeAiResponse } from "@/lib/ai-router";
import { normalizeCompanyRecord } from "@/lib/company-profile";
import { getRoleFoundationTraining } from "@/lib/employee-foundation";
import { resolveLocalRuleResponse } from "@/lib/local-ai-handler";
import {
  buildManagerDirectiveRuntimeBrief,
  extractManagerDirectivePatch,
  mergeManagerDirectivePatch,
} from "@/lib/manager-directives";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { IntegrationPlatform } from "@/lib/types";
import {
  applyWorkforceFeedback,
  createWorkforceExecutionPlan,
  refineWorkforceResponse,
  type WorkforceHistoryMessage,
  type WorkforceRole,
} from "@/lib/workforce-os";

type CoachPayload = {
  message?: string;
  mode?: "coach" | "test";
  customerIdentifier?: string;
  platform?: IntegrationPlatform;
};

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

type ChatRow = {
  id: string;
  sender: "user" | "ai";
  message: string;
  created_at: string;
  customer_identifier: string;
};

function toRole(roleKey: string | null | undefined): WorkforceRole {
  if (roleKey === "support" || roleKey === "hr" || roleKey === "sales") {
    return roleKey;
  }
  if (roleKey === "custom") {
    return "custom";
  }
  return "sales";
}

function resolveThreadId(params: {
  mode: "coach" | "test";
  agentId: string;
  userId?: string;
  inputThreadId?: string;
}) {
  if (params.inputThreadId && params.inputThreadId.trim()) {
    return params.inputThreadId.trim();
  }
  const suffix = params.userId ?? "owner";
  if (params.mode === "test") {
    return `test:${params.agentId}:${suffix}`;
  }
  return `coach:${params.agentId}:${suffix}`;
}

export async function GET(request: Request, context: RouteContext) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const { id } = await context.params;
  if (!id) {
    return fail("Agent id is required.", 400);
  }

  const search = new URL(request.url).searchParams;
  const mode = search.get("mode") === "test" ? "test" : "coach";
  const customerIdentifier = resolveThreadId({
    mode,
    agentId: id,
    userId: scope.userId,
    inputThreadId: search.get("customerIdentifier") ?? undefined,
  });
  const limitRaw = Number.parseInt(search.get("limit") ?? "60", 10);
  const limit = Number.isNaN(limitRaw) ? 60 : Math.min(Math.max(limitRaw, 1), 200);

  const { data, error } = await supabaseServer
    .from("conversations")
    .select("id, sender, message, created_at, customer_identifier")
    .eq("company_id", scope.companyId)
    .eq("employee_id", id)
    .eq("customer_identifier", customerIdentifier)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) {
    return fail("Failed to load coaching history.", 500, error.message);
  }

  return ok({
    customerIdentifier,
    mode,
    messages: (data ?? []) as ChatRow[],
  });
}

export async function POST(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`agents:coach:${scope.companyId}`, 120, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const { id } = await context.params;
  if (!id) {
    return fail("Agent id is required.", 400);
  }

  const body = (await request.json().catch(() => ({}))) as CoachPayload;
  const message = body.message?.trim() ?? "";
  const mode = body.mode === "test" ? "test" : "coach";
  const platform = body.platform ?? "webchat";
  if (!message) {
    return fail("message is required.", 400);
  }

  const customerIdentifier = resolveThreadId({
    mode,
    agentId: id,
    userId: scope.userId,
    inputThreadId: body.customerIdentifier,
  });

  const [companyResult, agentResult, profileResult, assetsResult, historyResult] = await Promise.all([
    supabaseServer.from("companies").select("*").eq("id", scope.companyId).maybeSingle(),
    supabaseServer
      .from("ai_agents")
      .select("id, role_key, role_label, tone, system_prompt, behavior_rules")
      .eq("company_id", scope.companyId)
      .eq("id", id)
      .maybeSingle(),
    supabaseServer
      .from("agent_training_profiles")
      .select("company_knowledge, faqs, instruction, behavior_rules")
      .eq("company_id", scope.companyId)
      .eq("agent_id", id)
      .maybeSingle(),
    supabaseServer
      .from("knowledge_assets")
      .select("title, source_type, content")
      .eq("company_id", scope.companyId)
      .eq("agent_id", id)
      .order("created_at", { ascending: false })
      .limit(8),
    supabaseServer
      .from("conversations")
      .select("sender, message")
      .eq("company_id", scope.companyId)
      .eq("employee_id", id)
      .eq("customer_identifier", customerIdentifier)
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  if (companyResult.error || !companyResult.data) {
    return fail("Company not found.", 404, companyResult.error?.message);
  }
  const normalizedCompany = normalizeCompanyRecord(companyResult.data as Record<string, unknown>);
  if (!normalizedCompany) {
    return fail("Invalid company profile.", 404);
  }
  const companyIndustry =
    typeof (companyResult.data as Record<string, unknown>).industry === "string"
      ? ((companyResult.data as Record<string, unknown>).industry as string)
      : null;

  if (agentResult.error || !agentResult.data) {
    return fail("Agent not found.", 404, agentResult.error?.message);
  }
  const agent = agentResult.data;

  const knowledgeBlocks: Array<{ knowledge_type: string; content: string }> = [];
  const companyKnowledge =
    profileResult.data?.company_knowledge && typeof profileResult.data.company_knowledge === "object"
      ? (profileResult.data.company_knowledge as Record<string, unknown>)
      : {};

  Object.entries(companyKnowledge).forEach(([key, value]) => {
    if (typeof value === "string" && value.trim()) {
      knowledgeBlocks.push({
        knowledge_type: key,
        content: value.trim(),
      });
    }
  });

  const faqs = Array.isArray(profileResult.data?.faqs) ? profileResult.data?.faqs : [];
  faqs.forEach((faq) => {
    if (!faq || typeof faq !== "object") {
      return;
    }
    const faqRecord = faq as { question?: unknown; answer?: unknown };
    const question =
      typeof faqRecord.question === "string" ? faqRecord.question.trim() : "";
    const answer =
      typeof faqRecord.answer === "string" ? faqRecord.answer.trim() : "";
    if (question && answer) {
      knowledgeBlocks.push({
        knowledge_type: "faq",
        content: `Q: ${question} | A: ${answer}`,
      });
    }
  });

  if (typeof profileResult.data?.instruction === "string" && profileResult.data.instruction.trim()) {
    knowledgeBlocks.push({
      knowledge_type: "instruction",
      content: profileResult.data.instruction.trim(),
    });
  }

  (assetsResult.data ?? []).forEach((asset) => {
    const snippet = (asset.content ?? "").slice(0, 1200).trim();
    if (!snippet) {
      return;
    }
    knowledgeBlocks.push({
      knowledge_type: `asset_${asset.source_type}`,
      content: `${asset.title ?? "Knowledge Asset"}: ${snippet}`,
    });
  });

  const behaviorRules =
    agent.behavior_rules && typeof agent.behavior_rules === "object"
      ? (agent.behavior_rules as Record<string, unknown>)
      : {};
  Object.entries(behaviorRules).forEach(([key, value]) => {
    if (key === "manager_memories" || value === null || value === undefined) {
      return;
    }
    if (typeof value === "string" && value.trim()) {
      knowledgeBlocks.push({
        knowledge_type: `behavior_${key}`,
        content: value.trim(),
      });
      return;
    }
    if (typeof value === "number" || typeof value === "boolean") {
      knowledgeBlocks.push({
        knowledge_type: `behavior_${key}`,
        content: String(value),
      });
      return;
    }
    if (Array.isArray(value) && value.length > 0) {
      knowledgeBlocks.push({
        knowledge_type: `behavior_${key}`,
        content: value.map((item) => String(item)).join(", "),
      });
      return;
    }
    if (typeof value === "object") {
      const serialized = JSON.stringify(value);
      if (serialized.length > 2) {
        knowledgeBlocks.push({
          knowledge_type: `behavior_${key}`,
          content: serialized,
        });
      }
    }
  });
  const managerMemories = Array.isArray(behaviorRules.manager_memories)
    ? behaviorRules.manager_memories.slice(-10)
    : [];
  managerMemories.forEach((memory) => {
    if (!memory || typeof memory !== "object") {
      return;
    }
    const managerMessage =
      typeof (memory as Record<string, unknown>).managerMessage === "string"
        ? (memory as Record<string, unknown>).managerMessage
        : "";
    const agentReply =
      typeof (memory as Record<string, unknown>).agentReply === "string"
        ? (memory as Record<string, unknown>).agentReply
        : "";
    if (managerMessage && agentReply) {
      knowledgeBlocks.push({
        knowledge_type: "manager_memory",
        content: `Manager: ${managerMessage} | Agent: ${agentReply}`,
      });
    }
  });

  const role = toRole(agent.role_key);
  const roleFoundation = getRoleFoundationTraining(role);
  const history = (historyResult.data ?? [])
    .slice()
    .reverse()
    .map((row) => ({
      sender: row.sender === "ai" ? "ai" : "user",
      message: row.message ?? "",
    })) as WorkforceHistoryMessage[];

  const executionPlan = createWorkforceExecutionPlan({
    companyId: scope.companyId,
    role,
    companyName: normalizedCompany.companyName,
    industry: companyIndustry,
    platform,
    tone: agent.tone ?? "professional",
    userMessage: message,
    customerIdentifier,
    systemPrompt:
      agent.system_prompt ||
      `You are ${agent.role_label || "AI Employee"} for ${normalizedCompany.companyName}.`,
    training: [...roleFoundation, ...knowledgeBlocks],
    history,
    existingBehaviorRules: behaviorRules,
    mode,
  });
  const localRule = resolveLocalRuleResponse({
    message,
    role,
    companyName: normalizedCompany.companyName,
  });

  const modePrefix =
    mode === "coach"
      ? "Manager coaching mode: learn and optimize execution quality from manager guidance."
      : "Testing mode: simulate live execution quality without mutating persistent manager memory.";
  const managerDirectiveRuntime = buildManagerDirectiveRuntimeBrief(behaviorRules);

  const aiResult = localRule
    ? {
        text: localRule.response,
        provider: "none" as const,
        model: `local-${localRule.category}`,
        mode: executionPlan.modeOverride,
        attempts: [],
        usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
        estimatedCostUsd: 0,
        fallbackUsed: true,
      }
    : await routeAiResponse({
        companyId: scope.companyId,
        systemPrompt: managerDirectiveRuntime
          ? `${executionPlan.systemPrompt}\n${modePrefix}\n${managerDirectiveRuntime}`
          : `${executionPlan.systemPrompt}\n${modePrefix}`,
        userPrompt: executionPlan.userPrompt,
        modeOverride: executionPlan.modeOverride,
        metadata: {
          route: "/api/agents/[id]/coach",
          agentId: id,
          role: agent.role_key,
          mode,
          platform,
          intent: executionPlan.analysis.primaryIntent,
          conversationLanguage: executionPlan.analysis.conversationLanguage,
          complexity: executionPlan.analysis.complexity,
          riskLevel: executionPlan.analysis.riskLevel,
          shouldEscalate: executionPlan.analysis.shouldEscalate,
          policyIntent: executionPlan.analysis.policyIntent,
          rawMessageLength: message.length,
        },
      });
  const responseText = refineWorkforceResponse({
    role,
    analysis: executionPlan.analysis,
    userMessage: message,
    rawText: localRule
      ? localRule.response
      : aiResult.provider === "none"
        ? ""
        : aiResult.text || "I need more context to answer accurately.",
    history,
  });

  await supabaseServer.from("conversations").insert([
    {
      company_id: scope.companyId,
      employee_id: id,
      platform,
      customer_identifier: customerIdentifier,
      message,
      sender: "user",
    },
    {
      company_id: scope.companyId,
      employee_id: id,
      platform,
      customer_identifier: customerIdentifier,
      message: responseText,
      sender: "ai",
    },
  ]);

  if (mode === "coach") {
    const workforceBehaviorRules = applyWorkforceFeedback({
      companyId: scope.companyId,
      role,
      customerIdentifier,
      userMessage: message,
      aiResponse: responseText,
      analysis: executionPlan.analysis,
      existingBehaviorRules: behaviorRules,
      mode,
    });
    const directivePatch = extractManagerDirectivePatch(message);
    const patchedBehaviorRules = mergeManagerDirectivePatch(
      workforceBehaviorRules,
      directivePatch,
    );

    const nextMemories = [
      ...managerMemories,
      {
        managerMessage: message,
        agentReply: responseText,
        at: new Date().toISOString(),
      },
    ].slice(-80);

    const nextBehaviorRules = {
      ...patchedBehaviorRules,
      manager_memories: nextMemories,
    };

    const nowIso = new Date().toISOString();
    await Promise.allSettled([
      supabaseServer
        .from("ai_agents")
        .update({
          behavior_rules: nextBehaviorRules,
          updated_at: nowIso,
        })
        .eq("company_id", scope.companyId)
        .eq("id", id),
      supabaseServer
        .from("agent_training_profiles")
        .upsert(
          {
            company_id: scope.companyId,
            agent_id: id,
            behavior_rules: nextBehaviorRules,
            updated_at: nowIso,
          },
          { onConflict: "agent_id" },
        ),
    ]);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "agent_coaching_chat",
    resource: "conversations",
    details: {
      agentId: id,
      mode,
      customerIdentifier,
      provider: aiResult.provider,
      model: aiResult.model,
    },
  });

  return ok({
    mode,
    customerIdentifier,
    response: responseText,
    provider: aiResult.provider,
    model: aiResult.model,
    fallbackUsed: aiResult.fallbackUsed,
  });
}
