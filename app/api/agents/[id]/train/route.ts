import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type TrainPayload = {
  companyKnowledge?: {
    companyDescription?: string;
    productsServices?: string;
    pricingStructure?: string;
    policies?: string;
    tone?: string;
  };
  faqs?: Array<{ question: string; answer: string }>;
  instruction?: string;
  systemPrompt?: string;
  behaviorRules?: Record<string, unknown>;
};

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: Request, context: RouteContext) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const { id } = await context.params;
  if (!id) {
    return fail("Agent id is required.", 400);
  }

  const [profileResult, assetsResult, channelsResult, agentResult] = await Promise.all([
    supabaseServer
      .from("agent_training_profiles")
      .select("*")
      .eq("company_id", scope.companyId)
      .eq("agent_id", id)
      .maybeSingle(),
    supabaseServer
      .from("knowledge_assets")
      .select("id, source_type, source_ref, title, created_at")
      .eq("company_id", scope.companyId)
      .eq("agent_id", id)
      .order("created_at", { ascending: false }),
    supabaseServer
      .from("agent_channels")
      .select("platform, is_active")
      .eq("company_id", scope.companyId)
      .eq("agent_id", id),
    supabaseServer
      .from("ai_agents")
      .select("id, display_name, role_key, role_label, tone, status, system_prompt, behavior_rules")
      .eq("company_id", scope.companyId)
      .eq("id", id)
      .maybeSingle(),
  ]);

  if (agentResult.error || !agentResult.data) {
    return fail("Agent not found.", 404, agentResult.error?.message);
  }

  if (profileResult.error) {
    return fail("Failed to fetch training profile.", 500, profileResult.error.message);
  }

  if (assetsResult.error) {
    return fail("Failed to fetch knowledge assets.", 500, assetsResult.error.message);
  }

  if (channelsResult.error) {
    return fail("Failed to fetch channel assignments.", 500, channelsResult.error.message);
  }

  return ok({
    agent: agentResult.data,
    profile: profileResult.data ?? null,
    knowledgeAssets: assetsResult.data ?? [],
    channels: channelsResult.data ?? [],
  });
}

export async function PUT(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const limiter = checkRateLimit(`agents:train:${scope.companyId}`, 60, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const { id } = await context.params;
  if (!id) {
    return fail("Agent id is required.", 400);
  }

  const body = (await request.json()) as TrainPayload;
  const normalizedFaqs = (body.faqs ?? [])
    .map((item) => ({
      question: (item.question ?? "").trim(),
      answer: (item.answer ?? "").trim(),
    }))
    .filter((item) => item.question && item.answer);

  const { data: existing } = await supabaseServer
    .from("agent_training_profiles")
    .select("*")
    .eq("company_id", scope.companyId)
    .eq("agent_id", id)
    .maybeSingle();

  const mergedCompanyKnowledge = {
    ...(typeof existing?.company_knowledge === "object" && existing.company_knowledge
      ? (existing.company_knowledge as Record<string, unknown>)
      : {}),
    ...(body.companyKnowledge ?? {}),
  };

  const mergedBehaviorRules = {
    ...(typeof existing?.behavior_rules === "object" && existing.behavior_rules
      ? (existing.behavior_rules as Record<string, unknown>)
      : {}),
    ...(body.behaviorRules ?? {}),
  };

  const { error: upsertError } = await supabaseServer.from("agent_training_profiles").upsert(
    {
      company_id: scope.companyId,
      agent_id: id,
      company_knowledge: mergedCompanyKnowledge,
      faqs: normalizedFaqs.length > 0 ? normalizedFaqs : existing?.faqs ?? [],
      uploaded_knowledge: existing?.uploaded_knowledge ?? [],
      instruction: body.instruction ?? existing?.instruction ?? "",
      system_prompt: body.systemPrompt ?? existing?.system_prompt ?? null,
      behavior_rules: mergedBehaviorRules,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "agent_id" },
  );

  if (upsertError) {
    return fail("Failed to update training profile.", 500, upsertError.message);
  }

  const updates: Record<string, unknown> = {};
  if (body.systemPrompt) {
    updates.system_prompt = body.systemPrompt;
  }
  if (body.behaviorRules) {
    updates.behavior_rules = body.behaviorRules;
  }
  if (body.companyKnowledge?.tone) {
    updates.tone = body.companyKnowledge.tone;
  }

  if (Object.keys(updates).length > 0) {
    const { error: agentError } = await supabaseServer
      .from("ai_agents")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("company_id", scope.companyId)
      .eq("id", id);

    if (agentError) {
      return fail("Training saved but failed to sync AI agent.", 500, agentError.message);
    }
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "agent_training_updated",
    resource: "agent_training_profiles",
    details: { agentId: id },
  });

  return ok({ updated: true });
}

