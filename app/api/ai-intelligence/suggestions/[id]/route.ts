import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type SuggestionActionPayload = {
  action?: "apply" | "ignore";
  managerInstruction?: string;
};

function normalizeRole(roleKey: string | null) {
  if (roleKey === "sales" || roleKey === "support" || roleKey === "hr") {
    return roleKey;
  }
  return "support";
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  const { id } = await context.params;

  const limiter = checkRateLimit(`ai-intelligence:suggestion:${scope.companyId}`, 120, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json().catch(() => ({}))) as SuggestionActionPayload;
  const action = body.action;
  if (action !== "apply" && action !== "ignore") {
    return fail("action must be apply or ignore.", 400);
  }

  const suggestion = await supabaseServer
    .from("ai_improvement_suggestions")
    .select("id,ai_agent_id,title,suggested_update,status")
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .maybeSingle();

  if (suggestion.error) {
    return fail("Failed to fetch suggestion.", 500, suggestion.error.message);
  }
  if (!suggestion.data) {
    return fail("Suggestion not found.", 404);
  }

  if (suggestion.data.status === "applied" && action === "apply") {
    return ok({
      id,
      status: "applied",
      message: "Suggestion already applied.",
    });
  }

  const now = new Date().toISOString();
  if (action === "ignore") {
    const ignored = await supabaseServer
      .from("ai_improvement_suggestions")
      .update({
        status: "ignored",
        updated_at: now,
      })
      .eq("company_id", scope.companyId)
      .eq("id", id)
      .select("id,status,updated_at")
      .maybeSingle();

    if (ignored.error || !ignored.data) {
      return fail("Failed to ignore suggestion.", 500, ignored.error?.message);
    }

    await logAuditEvent({
      companyId: scope.companyId,
      userId: scope.userId ?? null,
      action: "ai_suggestion_ignored",
      resource: "ai_improvement_suggestions",
      details: {
        suggestionId: id,
      },
    });

    return ok({
      id: ignored.data.id,
      status: ignored.data.status,
      updatedAt: ignored.data.updated_at,
    });
  }

  const resolvedInstruction =
    (typeof body.managerInstruction === "string" && body.managerInstruction.trim()) ||
    suggestion.data.suggested_update;
  const instructionText = resolvedInstruction.trim().slice(0, 5000);

  if (suggestion.data.ai_agent_id) {
    const agent = await supabaseServer
      .from("ai_agents")
      .select("id,role_key")
      .eq("company_id", scope.companyId)
      .eq("id", suggestion.data.ai_agent_id)
      .maybeSingle();

    if (agent.data) {
      const employee = await supabaseServer
        .from("employees")
        .select("id")
        .eq("company_id", scope.companyId)
        .eq("role", normalizeRole(agent.data.role_key))
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (employee.data?.id) {
        await supabaseServer.from("employee_training").insert({
          employee_id: employee.data.id,
          knowledge_type: "ai_intelligence_suggestion",
          content: `${suggestion.data.title}: ${instructionText}`,
          created_at: now,
        });
      }

      const profile = await supabaseServer
        .from("agent_training_profiles")
        .select("id,instruction")
        .eq("company_id", scope.companyId)
        .eq("agent_id", agent.data.id)
        .maybeSingle();

      if (profile.data?.id) {
        const currentInstruction = typeof profile.data.instruction === "string" ? profile.data.instruction.trim() : "";
        const mergedInstruction = [currentInstruction, `AI Intelligence Update: ${instructionText}`]
          .filter(Boolean)
          .join("\n\n")
          .slice(0, 8000);

        await supabaseServer
          .from("agent_training_profiles")
          .update({
            instruction: mergedInstruction,
            updated_at: now,
          })
          .eq("id", profile.data.id);
      }
    }
  }

  const applied = await supabaseServer
    .from("ai_improvement_suggestions")
    .update({
      status: "applied",
      updated_at: now,
      applied_by: scope.userId ?? null,
      applied_at: now,
      metadata: {
        instructionApplied: instructionText,
      },
    })
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .select("id,status,updated_at,applied_at")
    .maybeSingle();

  if (applied.error || !applied.data) {
    return fail("Failed to apply suggestion.", 500, applied.error?.message);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "ai_suggestion_applied",
    resource: "ai_improvement_suggestions",
    details: {
      suggestionId: id,
      instructionLength: instructionText.length,
    },
  });

  return ok({
    id: applied.data.id,
    status: applied.data.status,
    updatedAt: applied.data.updated_at,
    appliedAt: applied.data.applied_at,
  });
}

