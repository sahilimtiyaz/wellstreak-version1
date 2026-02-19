import { fail, resolveCompanyScope } from "@/lib/api";
import { routeAiResponse } from "@/lib/ai-router";
import { buildStructuredPrompt } from "@/lib/ai";
import { normalizeCompanyRecord } from "@/lib/company-profile";
import { checkRateLimit, isSameOriginRequest } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { EmployeeRole, IntegrationPlatform } from "@/lib/types";

type StreamPayload = {
  platform: IntegrationPlatform;
  employeeRole?: EmployeeRole;
  agentId?: string;
  customerIdentifier: string;
  message: string;
};

function normalizeRole(role?: EmployeeRole): EmployeeRole {
  if (role === "support" || role === "hr") {
    return role;
  }
  return "sales";
}

function mapAgentRoleToEmployeeRole(roleKey: string | null | undefined, fallback: EmployeeRole): EmployeeRole {
  if (roleKey === "support" || roleKey === "hr" || roleKey === "sales") {
    return roleKey;
  }
  return fallback;
}

async function resolveRoleContext(params: {
  companyId: string;
  employeeRole?: EmployeeRole;
  agentId?: string;
  platform: IntegrationPlatform;
  message: string;
}) {
  const preferredRole = normalizeRole(params.employeeRole);

  const companyResult = await supabaseServer
    .from("companies")
    .select("*")
    .eq("id", params.companyId)
    .single();
  if (companyResult.error || !companyResult.data) {
    throw new Error("Company not found.");
  }

  const normalizedCompany = normalizeCompanyRecord(companyResult.data as Record<string, unknown>);
  if (!normalizedCompany) {
    throw new Error("Invalid company profile.");
  }

  const hasAgentId = typeof params.agentId === "string" && params.agentId.length > 0;
  const specificAgentResult = hasAgentId
    ? await supabaseServer
        .from("ai_agents")
        .select("id, role_key, tone, system_prompt, behavior_rules")
        .eq("company_id", params.companyId)
        .eq("id", params.agentId as string)
        .eq("is_active", true)
        .maybeSingle()
    : { data: null };

  const roleAgentResult = !specificAgentResult.data
    ? await supabaseServer
        .from("ai_agents")
        .select("id, role_key, tone, system_prompt, behavior_rules")
        .eq("company_id", params.companyId)
        .eq("role_key", preferredRole)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  const fallbackAgentResult = !specificAgentResult.data && !roleAgentResult.data
    ? await supabaseServer
        .from("ai_agents")
        .select("id, role_key, tone, system_prompt, behavior_rules")
        .eq("company_id", params.companyId)
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null };

  const agent = specificAgentResult.data ?? roleAgentResult.data ?? fallbackAgentResult.data;

  if (agent) {
    const trainingResult = await supabaseServer
      .from("agent_training_profiles")
      .select("company_knowledge, faqs, instruction")
      .eq("company_id", params.companyId)
      .eq("agent_id", agent.id)
      .maybeSingle();

    const assetsResult = await supabaseServer
      .from("knowledge_assets")
      .select("title, source_type, content")
      .eq("company_id", params.companyId)
      .eq("agent_id", agent.id)
      .order("created_at", { ascending: false })
      .limit(6);

    const trainingBlocks: Array<{ knowledge_type: string; content: string }> = [];
    const knowledge = (trainingResult.data?.company_knowledge ?? {}) as Record<string, unknown>;
    Object.entries(knowledge).forEach(([key, value]) => {
      if (typeof value === "string" && value.trim()) {
        trainingBlocks.push({ knowledge_type: key, content: value.trim() });
      }
    });

    const faqList = Array.isArray(trainingResult.data?.faqs) ? trainingResult.data?.faqs : [];
    faqList.forEach((faq) => {
      if (faq && typeof faq === "object") {
        const question = typeof (faq as Record<string, unknown>).question === "string" ? (faq as Record<string, unknown>).question : "";
        const answer = typeof (faq as Record<string, unknown>).answer === "string" ? (faq as Record<string, unknown>).answer : "";
        if (question && answer) {
          trainingBlocks.push({
            knowledge_type: "faq",
            content: `Q: ${question} | A: ${answer}`,
          });
        }
      }
    });

    if (typeof trainingResult.data?.instruction === "string" && trainingResult.data.instruction.trim()) {
      trainingBlocks.push({
        knowledge_type: "instruction",
        content: trainingResult.data.instruction.trim(),
      });
    }

    (assetsResult.data ?? []).forEach((asset) => {
      if (!asset.content) {
        return;
      }
      const snippet = asset.content.slice(0, 1000).trim();
      if (!snippet) {
        return;
      }
      trainingBlocks.push({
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
        trainingBlocks.push({
          knowledge_type: `behavior_${key}`,
          content: value.trim(),
        });
        return;
      }
      if (typeof value === "number" || typeof value === "boolean") {
        trainingBlocks.push({
          knowledge_type: `behavior_${key}`,
          content: String(value),
        });
        return;
      }
      if (Array.isArray(value) && value.length > 0) {
        trainingBlocks.push({
          knowledge_type: `behavior_${key}`,
          content: value.map((item) => String(item)).join(", "),
        });
        return;
      }
      if (typeof value === "object") {
        const serialized = JSON.stringify(value);
        if (serialized.length > 2) {
          trainingBlocks.push({
            knowledge_type: `behavior_${key}`,
            content: serialized,
          });
        }
      }
    });
    const managerMemories = Array.isArray(behaviorRules.manager_memories)
      ? behaviorRules.manager_memories.slice(-6)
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
      if (!managerMessage || !agentReply) {
        return;
      }
      trainingBlocks.push({
        knowledge_type: "manager_memory",
        content: `Manager: ${managerMessage} | Agent: ${agentReply}`,
      });
    });

    const resolvedRole = mapAgentRoleToEmployeeRole(agent.role_key, preferredRole);

    const prompt = buildStructuredPrompt({
      role: resolvedRole,
      platform: params.platform,
      companyName: normalizedCompany.companyName,
      tone: agent.tone || "professional",
      training: trainingBlocks,
      userMessage: params.message,
    });

    return {
      agentId: agent.id as string,
      role: resolvedRole,
      prompt: `${agent.system_prompt || "You are a structured Well Streak AI employee."}\n\n${prompt}`,
    };
  }

  const employeeResult = await supabaseServer
    .from("employees")
    .select("id, tone")
    .eq("company_id", params.companyId)
    .eq("role", preferredRole)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!employeeResult.data) {
    const prompt = buildStructuredPrompt({
      role: preferredRole,
      platform: params.platform,
      companyName: normalizedCompany.companyName,
      tone: "professional",
      training: [],
      userMessage: params.message,
    });

    return {
      agentId: null,
      role: preferredRole,
      prompt,
    };
  }

  const trainingResult = await supabaseServer
    .from("employee_training")
    .select("knowledge_type, content")
    .eq("employee_id", employeeResult.data.id);

  const prompt = buildStructuredPrompt({
    role: preferredRole,
    platform: params.platform,
    companyName: normalizedCompany.companyName,
    tone: employeeResult.data.tone || "professional",
    training: trainingResult.data ?? [],
    userMessage: params.message,
  });

  return {
    agentId: employeeResult.data.id as string,
    role: preferredRole,
    prompt,
  };
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, {
    requireUser: false,
    allowWidget: true,
    requireActiveSubscription: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const body = (await request.json()) as StreamPayload;
  if (!body.platform || !body.customerIdentifier || !body.message || (!body.employeeRole && !body.agentId)) {
    return fail("platform, customerIdentifier, message, and either employeeRole or agentId are required.", 400);
  }

  const limiter = checkRateLimit(`ai:stream:${scope.companyId}:${body.customerIdentifier}`, 90, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  let roleContext: { agentId: string | null; role: EmployeeRole; prompt: string };
  try {
    roleContext = await resolveRoleContext({
      companyId: scope.companyId,
      employeeRole: body.employeeRole,
      agentId: body.agentId,
      platform: body.platform,
      message: body.message,
    });
  } catch (error) {
    return fail("Failed to resolve AI context.", 500, String(error));
  }

  const aiResult = await routeAiResponse({
    companyId: scope.companyId,
    systemPrompt:
      "You are a high-performance, role-based AI employee. Stay natural and human-like while strictly following company-approved knowledge, policy rules, and escalation boundaries.",
    userPrompt: roleContext.prompt,
    metadata: {
      route: "/api/ai/stream",
      role: roleContext.role,
      platform: body.platform,
      agentId: roleContext.agentId,
    },
  });
  const finalText = aiResult.text || "I need more context to respond accurately.";

  await supabaseServer.from("conversations").insert([
    {
      company_id: scope.companyId,
      employee_id: roleContext.agentId,
      platform: body.platform,
      customer_identifier: body.customerIdentifier,
      message: body.message,
      sender: "user",
    },
    {
      company_id: scope.companyId,
      employee_id: roleContext.agentId,
      platform: body.platform,
      customer_identifier: body.customerIdentifier,
      message: finalText,
      sender: "ai",
    },
  ]);

  const encoder = new TextEncoder();
  const chunks: string[] = [];
  for (let cursor = 0; cursor < finalText.length; cursor += 24) {
    chunks.push(finalText.slice(cursor, cursor + 24));
  }

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk));
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
      "X-AI-Provider": aiResult.provider,
      "X-AI-Model": aiResult.model,
      "X-AI-Mode": aiResult.mode,
    },
  });
}

