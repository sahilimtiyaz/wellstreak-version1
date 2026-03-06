import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function safeNodeKey(prefix: string) {
  const raw = `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  return raw.slice(0, 40);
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
  const { id } = await context.params;

  const limiter = checkRateLimit(`command-center:apply-reco:${scope.companyId}`, 80, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const recommendationResult = await supabaseServer
    .from("automation_recommendations")
    .select("id,title,description,trigger_config,action_config,status,applied_flow_id")
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .maybeSingle();

  if (recommendationResult.error) {
    return fail("Failed to fetch automation recommendation.", 500, recommendationResult.error.message);
  }
  if (!recommendationResult.data) {
    return fail("Automation recommendation not found.", 404);
  }

  if (recommendationResult.data.status === "applied" && recommendationResult.data.applied_flow_id) {
    return ok({
      recommendationId: recommendationResult.data.id,
      flowId: recommendationResult.data.applied_flow_id,
      status: "applied",
      message: "Recommendation already applied.",
    });
  }

  const now = new Date().toISOString();
  const flowInsert = await supabaseServer
    .from("automation_flows")
    .insert({
      company_id: scope.companyId,
      name: `Command Center: ${recommendationResult.data.title}`,
      description: recommendationResult.data.description,
      trigger_type: "message_received",
      trigger_config:
        recommendationResult.data.trigger_config &&
        typeof recommendationResult.data.trigger_config === "object"
          ? recommendationResult.data.trigger_config
          : {},
      is_active: true,
      created_by: scope.userId ?? null,
      updated_at: now,
    })
    .select("id")
    .single();

  if (flowInsert.error || !flowInsert.data?.id) {
    return fail("Failed to create automation flow from recommendation.", 500, flowInsert.error?.message);
  }

  const flowId = flowInsert.data.id;
  const triggerKey = safeNodeKey("trigger");
  const conditionKey = safeNodeKey("condition");
  const actionKey = safeNodeKey("action");

  const triggerConfig =
    recommendationResult.data.trigger_config && typeof recommendationResult.data.trigger_config === "object"
      ? (recommendationResult.data.trigger_config as Record<string, unknown>)
      : {};
  const actionConfig =
    recommendationResult.data.action_config && typeof recommendationResult.data.action_config === "object"
      ? (recommendationResult.data.action_config as Record<string, unknown>)
      : {};

  const conditionConfig = {
    field: String(triggerConfig.field ?? "message"),
    operator: String(triggerConfig.operator ?? "contains"),
    value: String(triggerConfig.value ?? ""),
    trueNextNodeKey: actionKey,
    falseNextNodeKey: null,
  };

  const nodeInsert = await supabaseServer.from("automation_nodes").insert([
    {
      company_id: scope.companyId,
      flow_id: flowId,
      node_key: triggerKey,
      node_type: "trigger",
      label: "Incoming message trigger",
      position_x: 120,
      position_y: 60,
      config: triggerConfig,
      next_node_key: conditionKey,
    },
    {
      company_id: scope.companyId,
      flow_id: flowId,
      node_key: conditionKey,
      node_type: "condition",
      label: "Pattern condition",
      position_x: 360,
      position_y: 60,
      config: conditionConfig,
      next_node_key: null,
    },
    {
      company_id: scope.companyId,
      flow_id: flowId,
      node_key: actionKey,
      node_type: "action",
      label: "Auto-response action",
      position_x: 620,
      position_y: 60,
      config: {
        actionType: String(actionConfig.actionType ?? "send_message"),
        message: String(actionConfig.message ?? "Thank you for your message. Our team will help you right away."),
      },
      next_node_key: null,
    },
  ]);

  if (nodeInsert.error) {
    await supabaseServer.from("automation_flows").delete().eq("id", flowId).eq("company_id", scope.companyId);
    return fail("Failed to create automation nodes from recommendation.", 500, nodeInsert.error.message);
  }

  const recommendationUpdate = await supabaseServer
    .from("automation_recommendations")
    .update({
      status: "applied",
      applied_flow_id: flowId,
      applied_by: scope.userId ?? null,
      applied_at: now,
      updated_at: now,
    })
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .select("id,status,applied_flow_id,applied_at")
    .maybeSingle();

  if (recommendationUpdate.error || !recommendationUpdate.data) {
    return fail("Failed to mark recommendation as applied.", 500, recommendationUpdate.error?.message);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "command_center_automation_applied",
    resource: "automation_recommendations",
    details: {
      recommendationId: id,
      flowId,
    },
  });

  return ok({
    recommendationId: recommendationUpdate.data.id,
    status: recommendationUpdate.data.status,
    flowId: recommendationUpdate.data.applied_flow_id,
    appliedAt: recommendationUpdate.data.applied_at,
  });
}

