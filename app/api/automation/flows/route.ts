import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type NodeType = "trigger" | "condition" | "action" | "delay" | "ai_decision";

type CreateFlowPayload = {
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

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`automation:flows:${scope.companyId}`, 240, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const flows = await supabaseServer
    .from("automation_flows")
    .select("id,name,description,trigger_type,trigger_config,is_active,created_by,created_at,updated_at")
    .eq("company_id", scope.companyId)
    .order("updated_at", { ascending: false })
    .limit(400);

  if (flows.error) {
    return fail("Failed to fetch automation flows.", 500, flows.error.message);
  }

  const flowIds = (flows.data ?? []).map((row) => row.id as string);
  const nodes =
    flowIds.length > 0
      ? await supabaseServer
          .from("automation_nodes")
          .select("flow_id,id,node_type")
          .eq("company_id", scope.companyId)
          .in("flow_id", flowIds)
      : { data: [], error: null };

  if (nodes.error) {
    return fail("Failed to fetch automation nodes.", 500, nodes.error.message);
  }

  const nodeCountMap = new Map<string, number>();
  const nodeTypeMap = new Map<string, Record<NodeType, number>>();
  (nodes.data ?? []).forEach((row) => {
    const flowId = row.flow_id as string;
    nodeCountMap.set(flowId, (nodeCountMap.get(flowId) ?? 0) + 1);
    const current = nodeTypeMap.get(flowId) ?? {
      trigger: 0,
      condition: 0,
      action: 0,
      delay: 0,
      ai_decision: 0,
    };
    const nodeType = row.node_type as NodeType;
    if (Object.prototype.hasOwnProperty.call(current, nodeType)) {
      current[nodeType] += 1;
    }
    nodeTypeMap.set(flowId, current);
  });

  const normalized = (flows.data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    triggerType: row.trigger_type,
    triggerConfig:
      row.trigger_config && typeof row.trigger_config === "object"
        ? (row.trigger_config as Record<string, unknown>)
        : {},
    isActive: row.is_active,
    nodeCount: nodeCountMap.get(row.id as string) ?? 0,
    nodeTypeBreakdown: nodeTypeMap.get(row.id as string) ?? {
      trigger: 0,
      condition: 0,
      action: 0,
      delay: 0,
      ai_decision: 0,
    },
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  return ok(normalized);
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`automation:create:${scope.companyId}`, 120, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json().catch(() => ({}))) as CreateFlowPayload;
  const name = body.name?.trim();
  if (!name) {
    return fail("name is required.", 400);
  }

  const insertFlow = await supabaseServer
    .from("automation_flows")
    .insert({
      company_id: scope.companyId,
      name: name.slice(0, 160),
      description: body.description?.trim().slice(0, 1000) ?? null,
      trigger_type: body.triggerType?.trim().slice(0, 120) || "message_received",
      trigger_config:
        body.triggerConfig && typeof body.triggerConfig === "object" ? body.triggerConfig : {},
      is_active: typeof body.isActive === "boolean" ? body.isActive : true,
      created_by: scope.userId ?? null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select("id,name,description,trigger_type,trigger_config,is_active,created_at,updated_at")
    .single();

  if (insertFlow.error || !insertFlow.data?.id) {
    return fail("Failed to create automation flow.", 500, insertFlow.error?.message);
  }

  if (Array.isArray(body.nodes) && body.nodes.length > 0) {
    const payload = body.nodes
      .slice(0, 120)
      .filter((node) => node.nodeKey && node.nodeType && node.label)
      .map((node) => ({
        company_id: scope.companyId,
        flow_id: insertFlow.data.id,
        node_key: node.nodeKey.trim().slice(0, 80),
        node_type: node.nodeType,
        label: node.label.trim().slice(0, 160),
        position_x: Number(node.positionX ?? 0),
        position_y: Number(node.positionY ?? 0),
        config: node.config && typeof node.config === "object" ? node.config : {},
        next_node_key: node.nextNodeKey?.trim().slice(0, 80) || null,
      }));

    if (payload.length > 0) {
      await supabaseServer.from("automation_nodes").insert(payload);
    }
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "automation_flow_created",
    resource: "automation_flows",
    details: {
      flowId: insertFlow.data.id,
      name: insertFlow.data.name,
    },
  });

  return ok({
    id: insertFlow.data.id,
    name: insertFlow.data.name,
    description: insertFlow.data.description,
    triggerType: insertFlow.data.trigger_type,
    triggerConfig:
      insertFlow.data.trigger_config && typeof insertFlow.data.trigger_config === "object"
        ? (insertFlow.data.trigger_config as Record<string, unknown>)
        : {},
    isActive: insertFlow.data.is_active,
    createdAt: insertFlow.data.created_at,
    updatedAt: insertFlow.data.updated_at,
  });
}

