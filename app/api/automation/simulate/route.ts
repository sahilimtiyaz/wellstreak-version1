import { analyzeInboundMessage } from "@/lib/business-os-intelligence";
import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type SimulatePayload = {
  flowId?: string;
  message?: string;
  channel?: "whatsapp" | "instagram" | "facebook" | "telegram" | "webchat";
  customerIdentifier?: string;
};

type FlowNode = {
  node_key: string;
  node_type: "trigger" | "condition" | "action" | "delay" | "ai_decision";
  label: string;
  config: Record<string, unknown> | null;
  next_node_key: string | null;
};

function evaluateCondition(message: string, config: Record<string, unknown>) {
  const field = String(config.field ?? "message").toLowerCase();
  if (field !== "message") {
    return false;
  }
  const operator = String(config.operator ?? "contains").toLowerCase();
  const value = String(config.value ?? "").toLowerCase().trim();
  const normalized = message.toLowerCase();

  if (!value) {
    return false;
  }

  if (operator === "equals") {
    return normalized === value;
  }
  if (operator === "starts_with") {
    return normalized.startsWith(value);
  }
  if (operator === "ends_with") {
    return normalized.endsWith(value);
  }
  if (operator === "not_contains") {
    return !normalized.includes(value);
  }
  return normalized.includes(value);
}

function nextKeyFromBranch(config: Record<string, unknown> | null, matched: boolean, fallback: string | null) {
  if (!config) {
    return fallback;
  }
  const branchKey = matched ? "trueNextNodeKey" : "falseNextNodeKey";
  const value = config[branchKey];
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }
  return fallback;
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

  const limiter = checkRateLimit(`automation:simulate:${scope.companyId}`, 150, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json().catch(() => ({}))) as SimulatePayload;
  const flowId = body.flowId?.trim();
  const message = body.message?.trim();
  if (!flowId || !message) {
    return fail("flowId and message are required.", 400);
  }

  const flow = await supabaseServer
    .from("automation_flows")
    .select("id,name,is_active")
    .eq("company_id", scope.companyId)
    .eq("id", flowId)
    .maybeSingle();

  if (flow.error) {
    return fail("Failed to fetch automation flow.", 500, flow.error.message);
  }
  if (!flow.data) {
    return fail("Automation flow not found.", 404);
  }

  const nodes = await supabaseServer
    .from("automation_nodes")
    .select("node_key,node_type,label,config,next_node_key")
    .eq("company_id", scope.companyId)
    .eq("flow_id", flowId)
    .order("created_at", { ascending: true });

  if (nodes.error) {
    return fail("Failed to fetch flow nodes.", 500, nodes.error.message);
  }

  const nodeList = (nodes.data ?? []) as FlowNode[];
  if (nodeList.length === 0) {
    return fail("Flow has no nodes configured.", 400);
  }

  const map = new Map(nodeList.map((node) => [node.node_key, node]));
  const triggerNode = nodeList.find((node) => node.node_type === "trigger");
  let currentKey: string | null = triggerNode?.node_key ?? nodeList[0].node_key ?? null;

  const trace: Array<Record<string, unknown>> = [];
  let actionOutput: string | null = null;
  let recommendedPath = "none";
  const analysis = analyzeInboundMessage({
    message,
    existingLeadScore: 0,
  });

  for (let step = 0; step < 40; step += 1) {
    if (!currentKey) {
      break;
    }
    const node = map.get(currentKey);
    if (!node) {
      trace.push({
        step: step + 1,
        type: "missing_node",
        nodeKey: currentKey,
      });
      break;
    }

    if (node.node_type === "trigger") {
      trace.push({
        step: step + 1,
        nodeKey: node.node_key,
        type: node.node_type,
        label: node.label,
        matched: true,
      });
      currentKey = node.next_node_key;
      continue;
    }

    if (node.node_type === "condition") {
      const matched = evaluateCondition(message, node.config ?? {});
      trace.push({
        step: step + 1,
        nodeKey: node.node_key,
        type: node.node_type,
        label: node.label,
        matched,
      });
      currentKey = nextKeyFromBranch(node.config, matched, node.next_node_key);
      recommendedPath = matched ? "condition_true" : "condition_false";
      continue;
    }

    if (node.node_type === "ai_decision") {
      const highIntent = analysis.purchaseIntent === "high" || analysis.leadScore >= 75;
      const branch = highIntent ? "high_intent" : "standard_path";
      trace.push({
        step: step + 1,
        nodeKey: node.node_key,
        type: node.node_type,
        label: node.label,
        decision: branch,
        leadScore: analysis.leadScore,
        purchaseIntent: analysis.purchaseIntent,
      });
      currentKey = nextKeyFromBranch(node.config, highIntent, node.next_node_key);
      recommendedPath = highIntent ? "ai_high_intent" : "ai_standard";
      continue;
    }

    if (node.node_type === "delay") {
      const delaySeconds = Number((node.config ?? {}).delaySeconds ?? 0);
      trace.push({
        step: step + 1,
        nodeKey: node.node_key,
        type: node.node_type,
        label: node.label,
        delaySeconds,
      });
      currentKey = node.next_node_key;
      continue;
    }

    if (node.node_type === "action") {
      const config = node.config ?? {};
      const actionType = String(config.actionType ?? "send_message");
      const messageTemplate = String(config.message ?? "").trim();
      actionOutput = messageTemplate || `Action executed: ${actionType}`;
      trace.push({
        step: step + 1,
        nodeKey: node.node_key,
        type: node.node_type,
        label: node.label,
        actionType,
        output: actionOutput,
      });
      currentKey = node.next_node_key;
      if (!currentKey) {
        break;
      }
      continue;
    }
  }

  await supabaseServer.from("automation_executions").insert({
    company_id: scope.companyId,
    flow_id: flowId,
    conversation_id: null,
    status: "completed",
    input_payload: {
      message,
      channel: body.channel ?? "webchat",
      customerIdentifier: body.customerIdentifier ?? null,
    },
    result_payload: {
      trace,
      actionOutput,
      recommendedPath,
      leadScore: analysis.leadScore,
      purchaseIntent: analysis.purchaseIntent,
    },
    created_at: new Date().toISOString(),
    finished_at: new Date().toISOString(),
  });

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "automation_simulation_run",
    resource: "automation_executions",
    details: {
      flowId,
      traceSteps: trace.length,
      recommendedPath,
    },
  });

  return ok({
    flowId,
    trace,
    actionOutput,
    recommendedPath,
    leadScore: analysis.leadScore,
    purchaseIntent: analysis.purchaseIntent,
    tags: analysis.tags,
    shouldEscalate: analysis.shouldEscalate,
  });
}
