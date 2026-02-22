import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type StatusAction = "activate" | "pause" | "terminate";

type Payload = {
  action?: StatusAction;
};

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function nextState(action: StatusAction) {
  if (action === "activate") {
    return { status: "online", isActive: true };
  }
  if (action === "pause") {
    return { status: "paused", isActive: false };
  }
  return { status: "offline", isActive: false };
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

  const limiter = checkRateLimit(`agents:status:${scope.companyId}`, 80, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const { id } = await context.params;
  if (!id) {
    return fail("Agent id is required.", 400);
  }

  const body = (await request.json().catch(() => ({}))) as Payload;
  const action = body.action;
  if (!action || !["activate", "pause", "terminate"].includes(action)) {
    return fail("action must be one of: activate, pause, terminate.", 400);
  }

  const { data: agent, error: agentError } = await supabaseServer
    .from("ai_agents")
    .select("id, role_key, tone")
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .maybeSingle();

  if (agentError || !agent) {
    return fail("Agent not found.", 404, agentError?.message);
  }

  const state = nextState(action);
  const { error: updateError } = await supabaseServer
    .from("ai_agents")
    .update({
      status: state.status,
      is_active: state.isActive,
      updated_at: new Date().toISOString(),
    })
    .eq("company_id", scope.companyId)
    .eq("id", id);

  if (updateError) {
    return fail("Failed to update agent status.", 500, updateError.message);
  }

  const roleKey = agent.role_key;
  if (roleKey === "sales" || roleKey === "support" || roleKey === "hr") {
    if (action === "activate") {
      const roleEmployeeQuery = await supabaseServer
        .from("employees")
        .select("id")
        .eq("company_id", scope.companyId)
        .eq("role", roleKey)
        .limit(1)
        .maybeSingle();

      if (roleEmployeeQuery.data) {
        await supabaseServer
          .from("employees")
          .update({
            is_active: true,
            tone: agent.tone ?? "professional",
          })
          .eq("company_id", scope.companyId)
          .eq("role", roleKey);
      } else {
        await supabaseServer.from("employees").insert({
          company_id: scope.companyId,
          role: roleKey,
          tone: agent.tone ?? "professional",
          is_active: true,
          allowed_actions: [],
          escalation_rules: [],
          platform_behavior_rules: [],
        });
      }
    } else {
      const { count } = await supabaseServer
        .from("ai_agents")
        .select("id", { count: "exact", head: true })
        .eq("company_id", scope.companyId)
        .eq("role_key", roleKey)
        .eq("is_active", true);

      if (!count || count <= 0) {
        await supabaseServer
          .from("employees")
          .update({ is_active: false })
          .eq("company_id", scope.companyId)
          .eq("role", roleKey);
      }
    }
  }

  if (action === "terminate") {
    await supabaseServer
      .from("agent_channels")
      .update({ is_active: false })
      .eq("company_id", scope.companyId)
      .eq("agent_id", id);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "agent_status_updated",
    resource: "ai_agents",
    details: {
      agentId: id,
      requestedAction: action,
      nextStatus: state.status,
      isActive: state.isActive,
    },
  });

  return ok({
    id,
    status: state.status,
    isActive: state.isActive,
  });
}
