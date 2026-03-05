import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type NodeType = "trigger" | "condition" | "action" | "delay" | "ai_decision";

type UpdateFlowPayload = {
  name?: string;
  description?: string;
  triggerType?: string;
  triggerConfig?: Record<string, unknown>;
  isActive?: boolean;
  nodes?: Array<{
    nodeKey: string;
    nodeType: NodeType;
    label: string;
    positionX?: number;
    positionY?: number;
    config?: Record<string, unknown>;
    nextNodeKey?: string | null;
  }>;
};

export async function GET(request: Request, context: RouteContext) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  const { id } = await context.params;

  const flow = await supabaseServer
    .from("automation_flows")
    .select("id,name,description,trigger_type,trigger_config,is_active,created_by,created_at,updated_at")
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .maybeSingle();

  if (flow.error) {
    return fail("Failed to fetch automation flow.", 500, flow.error.message);
  }
  if (!flow.data) {
    return fail("Automation flow not found.", 404);
  }

  const nodes = await supabaseServer
    .from("automation_nodes")
    .select("id,node_key,node_type,label,position_x,position_y,config,next_node_key,created_at")
    .eq("company_id", scope.companyId)
    .eq("flow_id", id)
    .order("created_at", { ascending: true });

  if (nodes.error) {
    return fail("Failed to fetch automation nodes.", 500, nodes.error.message);
  }

  return ok({
    id: flow.data.id,
    name: flow.data.name,
    description: flow.data.description,
    triggerType: flow.data.trigger_type,
    triggerConfig:
      flow.data.trigger_config && typeof flow.data.trigger_config === "object"
        ? (flow.data.trigger_config as Record<string, unknown>)
        : {},
    isActive: flow.data.is_active,
    createdBy: flow.data.created_by,
    createdAt: flow.data.created_at,
    updatedAt: flow.data.updated_at,
    nodes: (nodes.data ?? []).map((node) => ({
      id: node.id,
      nodeKey: node.node_key,
      nodeType: node.node_type,
      label: node.label,
      positionX: node.position_x,
      positionY: node.position_y,
      config: node.config && typeof node.config === "object" ? (node.config as Record<string, unknown>) : {},
      nextNodeKey: node.next_node_key,
      createdAt: node.created_at,
    })),
  });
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

  const limiter = checkRateLimit(`automation:update:${scope.companyId}`, 120, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json().catch(() => ({}))) as UpdateFlowPayload;
  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (typeof body.name === "string" && body.name.trim()) {
    updatePayload.name = body.name.trim().slice(0, 160);
  }
  if (Object.prototype.hasOwnProperty.call(body, "description")) {
    updatePayload.description = typeof body.description === "string" ? body.description.trim().slice(0, 1000) : null;
  }
  if (typeof body.triggerType === "string" && body.triggerType.trim()) {
    updatePayload.trigger_type = body.triggerType.trim().slice(0, 120);
  }
  if (body.triggerConfig && typeof body.triggerConfig === "object") {
    updatePayload.trigger_config = body.triggerConfig;
  }
  if (typeof body.isActive === "boolean") {
    updatePayload.is_active = body.isActive;
  }

  const flow = await supabaseServer
    .from("automation_flows")
    .update(updatePayload)
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .select("id,name,description,trigger_type,trigger_config,is_active,updated_at")
    .maybeSingle();

  if (flow.error) {
    return fail("Failed to update automation flow.", 500, flow.error.message);
  }
  if (!flow.data) {
    return fail("Automation flow not found.", 404);
  }

  if (Array.isArray(body.nodes)) {
    await supabaseServer
      .from("automation_nodes")
      .delete()
      .eq("company_id", scope.companyId)
      .eq("flow_id", id);

    const nodesPayload = body.nodes
      .slice(0, 150)
      .filter((node) => node.nodeKey && node.nodeType && node.label)
      .map((node) => ({
        company_id: scope.companyId,
        flow_id: id,
        node_key: node.nodeKey.trim().slice(0, 80),
        node_type: node.nodeType,
        label: node.label.trim().slice(0, 160),
        position_x: Number(node.positionX ?? 0),
        position_y: Number(node.positionY ?? 0),
        config: node.config && typeof node.config === "object" ? node.config : {},
        next_node_key: node.nextNodeKey?.trim().slice(0, 80) || null,
      }));

    if (nodesPayload.length > 0) {
      const insertNodes = await supabaseServer.from("automation_nodes").insert(nodesPayload);
      if (insertNodes.error) {
        return fail("Failed to update automation nodes.", 500, insertNodes.error.message);
      }
    }
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "automation_flow_updated",
    resource: "automation_flows",
    details: {
      flowId: id,
      updatedFields: Object.keys(updatePayload),
      nodeCount: Array.isArray(body.nodes) ? body.nodes.length : null,
    },
  });

  return ok({
    id: flow.data.id,
    name: flow.data.name,
    description: flow.data.description,
    triggerType: flow.data.trigger_type,
    triggerConfig:
      flow.data.trigger_config && typeof flow.data.trigger_config === "object"
        ? (flow.data.trigger_config as Record<string, unknown>)
        : {},
    isActive: flow.data.is_active,
    updatedAt: flow.data.updated_at,
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  const { id } = await context.params;

  const limiter = checkRateLimit(`automation:delete:${scope.companyId}`, 80, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const deleted = await supabaseServer
    .from("automation_flows")
    .delete()
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (deleted.error) {
    return fail("Failed to delete automation flow.", 500, deleted.error.message);
  }
  if (!deleted.data) {
    return fail("Automation flow not found.", 404);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "automation_flow_deleted",
    resource: "automation_flows",
    details: {
      flowId: id,
    },
  });

  return ok({
    deleted: true,
    id,
  });
}

