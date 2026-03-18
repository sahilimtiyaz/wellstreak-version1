"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useRef, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { analyzeInboundMessage } from "@/lib/business-os-intelligence";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";
import { PENDING_TEMPLATE_INSTALL_KEY } from "@/lib/growth-distribution";

type NodeType = "trigger" | "condition" | "action" | "delay" | "ai_decision";
type TemplateId = "lead_capture" | "support_routing" | "discount_offer" | "follow_up" | "appointment_booking";
type WizardGoal = "pricing" | "qualify" | "support" | "follow_up" | "custom";

type FlowListItem = {
  id: string;
  name: string;
  description: string | null;
  triggerType: string;
  triggerConfig: Record<string, unknown>;
  isActive: boolean;
  nodeCount: number;
  nodeTypeBreakdown: Record<NodeType, number>;
  createdAt: string;
  updatedAt: string;
};

type FlowNode = {
  id: string;
  nodeKey: string;
  nodeType: NodeType;
  label: string;
  positionX: number;
  positionY: number;
  config: Record<string, unknown>;
  nextNodeKey: string | null;
  createdAt: string;
};

type FlowDetail = {
  id: string;
  name: string;
  description: string | null;
  triggerType: string;
  triggerConfig: Record<string, unknown>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  nodes: FlowNode[];
};

type FlowNodeInput = {
  nodeKey: string;
  nodeType: NodeType;
  label: string;
  positionX?: number;
  positionY?: number;
  config?: Record<string, unknown>;
  nextNodeKey?: string | null;
};

type CreateFlowPayload = {
  name: string;
  description: string;
  triggerType: string;
  triggerConfig: Record<string, unknown>;
  isActive: boolean;
  nodes: FlowNodeInput[];
};

type SimulationResult = {
  flowId: string;
  trace: Array<Record<string, unknown>>;
  actionOutput: string | null;
  recommendedPath: string;
  leadScore: number;
  purchaseIntent: string;
  tags: string[];
  shouldEscalate: boolean;
};

const LOCAL_FLOW_PREFIX = "local-flow-";

const TRIGGERS = [
  { value: "message_received", label: "Customer Message", help: "Triggered when a customer sends a message." },
  { value: "contact_tagged", label: "Contact Update", help: "Triggered when contact tag/status changes." },
  { value: "lead_score_changed", label: "Lead Status Change", help: "Triggered when lead score changes." },
  { value: "manual", label: "Manual Test", help: "Triggered only during manual testing." },
] as const;

const TEMPLATES: Array<{ id: TemplateId; title: string; description: string }> = [
  { id: "lead_capture", title: "Lead Capture Automation", description: "Qualify price/product inquiries and tag lead." },
  { id: "support_routing", title: "Customer Support Routing", description: "Detect complaint, tag support issue, notify team." },
  { id: "discount_offer", title: "Discount Offer Automation", description: "Offer discount automatically for pricing intent." },
  { id: "follow_up", title: "Follow-Up Reminder", description: "Send follow-up after inactivity." },
  { id: "appointment_booking", title: "Appointment Booking", description: "Detect booking intent and send available slots." },
];

const WIZARD_GOALS: WizardGoal[] = ["pricing", "qualify", "support", "follow_up", "custom"];

function safeJsonParse(value: string): Record<string, unknown> {
  try {
    const parsed = value.trim() ? JSON.parse(value) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function key(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function chain(nodes: FlowNodeInput[]) {
  return nodes.map((node, idx) => ({ ...node, nextNodeKey: node.nextNodeKey ?? nodes[idx + 1]?.nodeKey ?? null }));
}

function normalizeHoursToSeconds(hoursValue: string) {
  const parsed = Number(hoursValue);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 3600;
  }
  return Math.max(60, Math.round(parsed * 3600));
}

function triggerMeta(triggerType: string) {
  return TRIGGERS.find((item) => item.value === triggerType);
}

function templatePayload(templateId: TemplateId): CreateFlowPayload {
  if (templateId === "lead_capture") {
    return {
      name: "Lead Capture Automation",
      description: "Qualify inbound leads and tag lead intent.",
      triggerType: "message_received",
      triggerConfig: { source: "template" },
      isActive: true,
      nodes: chain([
        { nodeKey: "trigger_message", nodeType: "trigger", label: "Customer message received" },
        { nodeKey: "cond_price", nodeType: "condition", label: "Detect price or product query", config: { field: "message", operator: "contains", value: "price" } },
        { nodeKey: "act_qualify", nodeType: "action", label: "Ask qualifying questions", config: { actionType: "send_message", message: "What product are you looking for and what is your budget?" } },
        { nodeKey: "act_tag", nodeType: "action", label: "Tag contact as Lead", config: { actionType: "tag_contact", tag: "lead" } },
      ]),
    };
  }

  if (templateId === "support_routing") {
    return {
      name: "Support Routing Automation",
      description: "Tag support issues and notify team.",
      triggerType: "message_received",
      triggerConfig: { source: "template" },
      isActive: true,
      nodes: chain([
        { nodeKey: "trigger_message", nodeType: "trigger", label: "Customer message received" },
        { nodeKey: "cond_complaint", nodeType: "condition", label: "Detect complaint intent", config: { field: "message", operator: "contains", value: "complaint" } },
        { nodeKey: "act_tag", nodeType: "action", label: "Tag support issue", config: { actionType: "tag_contact", tag: "support_issue" } },
        { nodeKey: "act_notify", nodeType: "action", label: "Notify team", config: { actionType: "notify_team" } },
      ]),
    };
  }

  if (templateId === "discount_offer") {
    return {
      name: "Discount Offer Automation",
      description: "Offer a discount on pricing inquiry.",
      triggerType: "message_received",
      triggerConfig: { source: "template" },
      isActive: true,
      nodes: chain([
        { nodeKey: "trigger_message", nodeType: "trigger", label: "Customer message received" },
        { nodeKey: "cond_price", nodeType: "condition", label: "Detect price intent", config: { field: "message", operator: "contains", value: "price" } },
        { nodeKey: "act_discount", nodeType: "action", label: "Offer discount", config: { actionType: "offer_discount", message: "We can offer 10% today. Want the checkout link?" } },
      ]),
    };
  }

  if (templateId === "follow_up") {
    return {
      name: "Follow-Up Reminder",
      description: "Send reminder after inactivity.",
      triggerType: "manual",
      triggerConfig: { source: "template", inactivityHours: 24 },
      isActive: true,
      nodes: chain([
        { nodeKey: "trigger_manual", nodeType: "trigger", label: "Manual trigger" },
        { nodeKey: "delay_24h", nodeType: "delay", label: "Wait 24 hours", config: { delaySeconds: 86400 } },
        { nodeKey: "act_followup", nodeType: "action", label: "Send follow-up", config: { actionType: "send_message", message: "Following up on your query. Need help with pricing or booking?" } },
      ]),
    };
  }

  return {
    name: "Appointment Booking",
    description: "Send available booking slots.",
    triggerType: "message_received",
    triggerConfig: { source: "template" },
    isActive: true,
    nodes: chain([
      { nodeKey: "trigger_message", nodeType: "trigger", label: "Customer message received" },
      { nodeKey: "cond_booking", nodeType: "condition", label: "Detect booking intent", config: { field: "message", operator: "contains", value: "booking" } },
      { nodeKey: "act_slots", nodeType: "action", label: "Send available slots", config: { actionType: "send_slots", message: "Available: 11:00, 2:30, 5:00. Reply with your preferred slot." } },
    ]),
  };
}

function templateIdFromPublicSlug(slug: string): TemplateId | null {
  if (slug === "lead-follow-up-automation") return "lead_capture";
  if (slug === "whatsapp-support-automation") return "support_routing";
  if (slug === "instagram-dm-responder") return "discount_offer";
  if (slug === "inactive-lead-follow-up") return "follow_up";
  if (slug === "appointment-booking-automation") return "appointment_booking";
  return null;
}

function aiPromptToPayload(prompt: string): CreateFlowPayload {
  const text = prompt.toLowerCase();
  if (text.includes("booking")) return templatePayload("appointment_booking");
  if (text.includes("follow")) return templatePayload("follow_up");
  if (text.includes("complaint") || text.includes("support")) return templatePayload("support_routing");
  if (text.includes("discount")) return templatePayload("discount_offer");
  if (text.includes("price") || text.includes("lead")) return templatePayload("lead_capture");
  return {
    name: "AI Generated Custom Flow",
    description: "Generated from plain-language instruction.",
    triggerType: "message_received",
    triggerConfig: { source: "ai_generate" },
    isActive: true,
    nodes: chain([
      { nodeKey: "trigger_message", nodeType: "trigger", label: "Customer message received" },
      { nodeKey: "cond_custom", nodeType: "condition", label: "Detect keyword", config: { field: "message", operator: "contains", value: "help" } },
      { nodeKey: "act_reply", nodeType: "action", label: "Send response", config: { actionType: "send_message", message: "Thanks for your message. Our team will assist you shortly." } },
    ]),
  };
}

function isLocalFlowId(flowId: string) {
  return flowId.startsWith(LOCAL_FLOW_PREFIX);
}

function localStorageKey(companyId: string) {
  return `wellstreak:automation:${companyId}`;
}

function mapFlowDetailToListItem(flow: FlowDetail): FlowListItem {
  const nodeTypeBreakdown: Record<NodeType, number> = {
    trigger: 0,
    condition: 0,
    action: 0,
    delay: 0,
    ai_decision: 0,
  };

  for (const node of flow.nodes) {
    nodeTypeBreakdown[node.nodeType] += 1;
  }

  return {
    id: flow.id,
    name: flow.name,
    description: flow.description,
    triggerType: flow.triggerType,
    triggerConfig: flow.triggerConfig,
    isActive: flow.isActive,
    nodeCount: flow.nodes.length,
    nodeTypeBreakdown,
    createdAt: flow.createdAt,
    updatedAt: flow.updatedAt,
  };
}

function readLocalFlows(companyId: string): FlowDetail[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(localStorageKey(companyId));
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item) => item && typeof item.id === "string" && typeof item.name === "string") as FlowDetail[];
  } catch {
    return [];
  }
}

function writeLocalFlows(companyId: string, flows: FlowDetail[]) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(localStorageKey(companyId), JSON.stringify(flows));
}

function buildLocalFlow(payload: CreateFlowPayload): FlowDetail {
  const now = new Date().toISOString();
  return {
    id: `${LOCAL_FLOW_PREFIX}${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: payload.name,
    description: payload.description,
    triggerType: payload.triggerType,
    triggerConfig: payload.triggerConfig,
    isActive: payload.isActive,
    createdAt: now,
    updatedAt: now,
    nodes: payload.nodes.map((node, index) => ({
      id: `${LOCAL_FLOW_PREFIX}node-${Date.now().toString(36)}-${index}`,
      nodeKey: node.nodeKey,
      nodeType: node.nodeType,
      label: node.label,
      positionX: node.positionX ?? 0,
      positionY: node.positionY ?? 0,
      config: node.config ?? {},
      nextNodeKey: node.nextNodeKey ?? null,
      createdAt: now,
    })),
  };
}

function evaluateLocalCondition(message: string, config: Record<string, unknown>) {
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

function resolveNextNode(config: Record<string, unknown>, matched: boolean, fallback: string | null) {
  const branchKey = matched ? "trueNextNodeKey" : "falseNextNodeKey";
  const branchValue = config[branchKey];
  if (typeof branchValue === "string" && branchValue.trim()) {
    return branchValue.trim();
  }
  return fallback;
}

function simulateFlowLocally(flow: FlowDetail, message: string): SimulationResult {
  const map = new Map(flow.nodes.map((node) => [node.nodeKey, node]));
  const triggerNode = flow.nodes.find((node) => node.nodeType === "trigger") ?? flow.nodes[0];
  let currentKey: string | null = triggerNode?.nodeKey ?? null;
  const trace: Array<Record<string, unknown>> = [];
  let actionOutput: string | null = null;
  let recommendedPath = "none";
  const analysis = analyzeInboundMessage({
    message,
    existingLeadScore: 0,
  });

  for (let step = 0; step < 40 && currentKey; step += 1) {
    const node = map.get(currentKey);
    if (!node) {
      break;
    }

    if (node.nodeType === "trigger") {
      trace.push({ step: step + 1, type: "trigger", label: node.label, matched: true });
      currentKey = node.nextNodeKey;
      continue;
    }

    if (node.nodeType === "condition") {
      const matched = evaluateLocalCondition(message, node.config);
      trace.push({ step: step + 1, type: "condition", label: node.label, matched });
      currentKey = resolveNextNode(node.config, matched, node.nextNodeKey);
      recommendedPath = matched ? "condition_true" : "condition_false";
      continue;
    }

    if (node.nodeType === "ai_decision") {
      const highIntent = analysis.purchaseIntent === "high" || analysis.leadScore >= 75;
      trace.push({
        step: step + 1,
        type: "ai_decision",
        label: node.label,
        decision: highIntent ? "high_intent" : "standard_path",
        leadScore: analysis.leadScore,
      });
      currentKey = resolveNextNode(node.config, highIntent, node.nextNodeKey);
      recommendedPath = highIntent ? "ai_high_intent" : "ai_standard";
      continue;
    }

    if (node.nodeType === "delay") {
      trace.push({
        step: step + 1,
        type: "delay",
        label: node.label,
        delaySeconds: Number(node.config.delaySeconds ?? 0),
      });
      currentKey = node.nextNodeKey;
      continue;
    }

    if (node.nodeType === "action") {
      const actionType = String(node.config.actionType ?? "send_message");
      const messageTemplate = String(node.config.message ?? "").trim();
      actionOutput = messageTemplate || `Action executed: ${actionType}`;
      trace.push({
        step: step + 1,
        type: "action",
        label: node.label,
        actionType,
        output: actionOutput,
      });
      currentKey = node.nextNodeKey;
      if (!currentKey) {
        break;
      }
    }
  }

  return {
    flowId: flow.id,
    trace,
    actionOutput,
    recommendedPath,
    leadScore: analysis.leadScore,
    purchaseIntent: analysis.purchaseIntent,
    tags: analysis.tags,
    shouldEscalate: analysis.shouldEscalate,
  };
}

export default function AutomationPage() {
  const templatesRef = useRef<HTMLDivElement | null>(null);
  const installedTemplateRef = useRef(false);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [remoteFlows, setRemoteFlows] = useState<FlowListItem[]>([]);
  const [localFlows, setLocalFlows] = useState<FlowDetail[]>([]);
  const [selectedFlowId, setSelectedFlowId] = useState("");
  const [flowDetail, setFlowDetail] = useState<FlowDetail | null>(null);
  const [loadingFlows, setLoadingFlows] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [creatingFlow, setCreatingFlow] = useState(false);
  const [savingFlow, setSavingFlow] = useState(false);
  const [simulateLoading, setSimulateLoading] = useState(false);
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [simulateMessage, setSimulateMessage] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState(1);
  const [showWizard, setShowWizard] = useState(false);
  const [wizardStep, setWizardStep] = useState<1 | 2>(1);
  const [wizardGoal, setWizardGoal] = useState<WizardGoal>("pricing");
  const [wizardPricingAction, setWizardPricingAction] = useState<"send_price" | "qualify" | "discount">("send_price");
  const [wizardKeyword, setWizardKeyword] = useState("price");
  const [wizardResponse, setWizardResponse] = useState("Thanks for your message. Here is the next step.");
  const [wizardFollowHours, setWizardFollowHours] = useState("24");
  const [assistantPrompt, setAssistantPrompt] = useState("");
  const [conditionKeyword, setConditionKeyword] = useState("price");
  const [conditionOperator, setConditionOperator] = useState("contains");
  const [actionType, setActionType] = useState("send_message");
  const [actionMessage, setActionMessage] = useState("Thanks for your message. Here are the next steps.");
  const [actionTag, setActionTag] = useState("lead");
  const [delayHours, setDelayHours] = useState("24");
  const [nodeKey, setNodeKey] = useState("");
  const [nodeType, setNodeType] = useState<NodeType>("trigger");
  const [nodeLabel, setNodeLabel] = useState("");
  const [nodeConfigText, setNodeConfigText] = useState("{}");
  const [nodeNextKey, setNodeNextKey] = useState("");
  const flows = useMemo(() => {
    const merged = new Map<string, FlowListItem>();
    for (const flow of remoteFlows) {
      merged.set(flow.id, flow);
    }
    for (const flow of localFlows) {
      merged.set(flow.id, mapFlowDetailToListItem(flow));
    }
    return Array.from(merged.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [remoteFlows, localFlows]);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const context = await loadClientCompanyContext();
      if (!active || !context?.companyId) return;
      const scoped = buildClientScopeHeaders(context);
      setCompanyId(context.companyId);
      if (scoped) setHeaders(scoped);
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!companyId) {
      setLocalFlows([]);
      return;
    }
    setLocalFlows(readLocalFlows(companyId));
  }, [companyId]);

  const persistLocalFlows = (updater: FlowDetail[] | ((current: FlowDetail[]) => FlowDetail[])) => {
    if (!companyId) {
      return;
    }

    setLocalFlows((current) => {
      const next = typeof updater === "function" ? updater(current) : updater;
      writeLocalFlows(companyId, next);
      return next;
    });
  };

  const loadFlows = async (scoped: Record<string, string>) => {
    setLoadingFlows(true);
    const response = await fetch("/api/automation/flows", { headers: scoped, cache: "no-store" });
    if (!response.ok) {
      setRemoteFlows([]);
      return setLoadingFlows(false);
    }
    const payload = (await response.json().catch(() => null)) as { data?: FlowListItem[] } | null;
    setRemoteFlows(payload?.data ?? []);
    setLoadingFlows(false);
  };

  const loadDetail = async (scoped: Record<string, string> | null, flowId: string) => {
    setLoadingDetail(true);
    const localFlow = localFlows.find((item) => item.id === flowId);
    if (localFlow) {
      setFlowDetail({
        ...localFlow,
        nodes: localFlow.nodes.map((node) => ({ ...node, config: { ...node.config } })),
      });
      setLoadingDetail(false);
      return;
    }
    if (!scoped) {
      setFlowDetail(null);
      setLoadingDetail(false);
      return;
    }
    const response = await fetch(`/api/automation/flows/${flowId}`, { headers: scoped, cache: "no-store" });
    if (!response.ok) {
      setFlowDetail(null);
      return setLoadingDetail(false);
    }
    const payload = (await response.json().catch(() => null)) as { data?: FlowDetail } | null;
    setFlowDetail(payload?.data ?? null);
    setLoadingDetail(false);
  };

  useEffect(() => {
    if (!headers) return;
    void loadFlows(headers);
    const t = setInterval(() => void loadFlows(headers), 20000);
    return () => clearInterval(t);
  }, [headers]);

  useEffect(() => {
    if (!selectedFlowId && flows[0]?.id) {
      setSelectedFlowId(flows[0].id);
      return;
    }

    if (selectedFlowId && !flows.some((flow) => flow.id === selectedFlowId)) {
      setSelectedFlowId(flows[0]?.id ?? "");
    }
  }, [flows, selectedFlowId]);

  useEffect(() => {
    if (!selectedFlowId) return setFlowDetail(null);
    void loadDetail(headers, selectedFlowId);
  }, [headers, selectedFlowId, localFlows]);

  const createFlow = async (payload: CreateFlowPayload, success: string) => {
    setCreatingFlow(true);
    setError(null);
    setStatus(null);
    const saveLocalFlow = (statusMessage: string) => {
      const localFlow = buildLocalFlow(payload);
      persistLocalFlows((current) => [localFlow, ...current.filter((item) => item.id !== localFlow.id)]);
      setSelectedFlowId(localFlow.id);
      setFlowDetail(localFlow);
      setStatus(statusMessage);
      setShowWizard(false);
      setCreatingFlow(false);
    };

    if (!headers) {
      saveLocalFlow(`${success} Saved locally in this workspace.`);
      return;
    }

    const response = await fetch("/api/automation/flows", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      const p = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (response.status >= 500) {
        saveLocalFlow(`${success} Saved locally while automation sync is unavailable.`);
        return;
      }
      setError(p?.error?.message ?? "Failed to create flow.");
      return setCreatingFlow(false);
    }
    const p = (await response.json().catch(() => null)) as { data?: { id?: string } } | null;
    setStatus(success);
    setCreatingFlow(false);
    setShowWizard(false);
    await loadFlows(headers);
    if (p?.data?.id) {
      setSelectedFlowId(p.data.id);
      await loadDetail(headers, p.data.id);
    }
  };

  useEffect(() => {
    if (installedTemplateRef.current || !companyId || typeof window === "undefined") {
      return;
    }

    const raw = window.localStorage.getItem(PENDING_TEMPLATE_INSTALL_KEY);
    if (!raw) {
      return;
    }

    try {
      const parsed = JSON.parse(raw) as { slug?: string } | null;
      const templateId = templateIdFromPublicSlug(parsed?.slug ?? "");
      window.localStorage.removeItem(PENDING_TEMPLATE_INSTALL_KEY);
      installedTemplateRef.current = true;

      if (!templateId) {
        return;
      }

      void createFlow(templatePayload(templateId), "Marketplace template installed.");
    } catch {
      window.localStorage.removeItem(PENDING_TEMPLATE_INSTALL_KEY);
      installedTemplateRef.current = true;
    }
  }, [companyId, headers]);

  const addDraftNode = (input: FlowNodeInput) => {
    if (!flowDetail) return;
    const nodes = flowDetail.nodes.map((n) => ({ ...n, config: { ...n.config } }));
    const tail = [...nodes].reverse().find((n) => !n.nextNodeKey);
    if (tail) tail.nextNodeKey = input.nodeKey;
    nodes.push({
      id: `draft-${Date.now()}-${input.nodeKey}`,
      nodeKey: input.nodeKey,
      nodeType: input.nodeType,
      label: input.label,
      positionX: input.positionX ?? 0,
      positionY: input.positionY ?? 0,
      config: input.config ?? {},
      nextNodeKey: input.nextNodeKey ?? null,
      createdAt: new Date().toISOString(),
    });
    setFlowDetail({ ...flowDetail, nodes });
  };

  const saveFlow = async () => {
    if (!flowDetail) return;
    setSavingFlow(true);
    setError(null);

    if (isLocalFlowId(flowDetail.id) || !headers) {
      const updatedFlow = {
        ...flowDetail,
        updatedAt: new Date().toISOString(),
      };
      persistLocalFlows((current) => current.map((item) => (item.id === updatedFlow.id ? updatedFlow : item)));
      setFlowDetail(updatedFlow);
      setSavingFlow(false);
      setStatus("Workflow saved.");
      return;
    }

    const response = await fetch(`/api/automation/flows/${flowDetail.id}`, {
      method: "PATCH",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        name: flowDetail.name,
        description: flowDetail.description,
        triggerType: flowDetail.triggerType,
        triggerConfig: flowDetail.triggerConfig,
        isActive: flowDetail.isActive,
        nodes: flowDetail.nodes.map((n) => ({ nodeKey: n.nodeKey, nodeType: n.nodeType, label: n.label, positionX: n.positionX, positionY: n.positionY, config: n.config, nextNodeKey: n.nextNodeKey })),
      }),
    });
    if (!response.ok) {
      const p = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(p?.error?.message ?? "Failed to save flow.");
      return setSavingFlow(false);
    }
    setSavingFlow(false);
    setStatus("Workflow saved.");
    await Promise.all([loadFlows(headers), loadDetail(headers, flowDetail.id)]);
  };

  const runSimulation = async () => {
    if (!flowDetail || !simulateMessage.trim()) return;
    setSimulateLoading(true);
    setError(null);
    setSimulation(null);

    if (isLocalFlowId(flowDetail.id) || !headers) {
      setSimulation(simulateFlowLocally(flowDetail, simulateMessage.trim()));
      setSimulateLoading(false);
      setStatus("Simulation completed.");
      return;
    }

    const response = await fetch("/api/automation/simulate", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ flowId: flowDetail.id, message: simulateMessage.trim(), channel: "webchat" }),
    });
    if (!response.ok) {
      setSimulation(simulateFlowLocally(flowDetail, simulateMessage.trim()));
      setSimulateLoading(false);
      setStatus("Simulation completed in workspace mode.");
      return;
    }
    const p = (await response.json().catch(() => null)) as { data?: SimulationResult } | null;
    setSimulation(p?.data ?? null);
    setSimulateLoading(false);
    setStatus("Simulation completed.");
  };

  const logicLines = useMemo(() => {
    if (!flowDetail || flowDetail.nodes.length === 0) return [];
    const map = new Map(flowDetail.nodes.map((n) => [n.nodeKey, n]));
    const start = flowDetail.nodes.find((n) => n.nodeType === "trigger") ?? flowDetail.nodes[0];
    const out: string[] = [];
    const seen = new Set<string>();
    let current: string | null = start.nodeKey;
    for (let i = 0; i < 10 && current && !seen.has(current); i += 1) {
      const node = map.get(current);
      if (!node) break;
      out.push(node.label);
      seen.add(current);
      current = node.nextNodeKey ?? (typeof node.config?.trueNextNodeKey === "string" ? String(node.config.trueNextNodeKey) : null);
    }
    return out;
  }, [flowDetail]);

  const simActions = useMemo(() => {
    if (!simulation) return [];
    return simulation.trace.filter((x) => String(x.type ?? "") === "action").map((x) => String(x.label ?? x.actionType ?? "Action"));
  }, [simulation]);

  return (
    <DashboardShell title="Workflow Automation" description="Build workflow automation with templates, guided setup, and fast simulation.">
      <section ref={templatesRef} className="glass-card p-4 sm:p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Quick Start Workflow Templates</h2>
            <p className="mt-1 text-sm text-white/70">Get started in 4 simple steps: Hire - Train - Connect - Go Live.</p>
          </div>
          <button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={() => { setShowWizard(true); setWizardStep(1); }}>Launch Custom Workflow</button>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {TEMPLATES.map((tpl) => (
            <article key={tpl.id} className="glass-card-soft p-3">
              <h3 className="text-sm font-semibold">{tpl.title}</h3>
              <p className="mt-2 min-h-[56px] text-xs text-white/70">{tpl.description}</p>
              <button type="button" className="btn-brand mt-3 w-full px-3 py-2 text-xs" disabled={creatingFlow} onClick={() => void createFlow(templatePayload(tpl.id), "Workflow template activated.")}>{creatingFlow ? "Setting things up..." : "Add & Activate"}</button>
            </article>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-white/10 bg-[#0c1529] p-3">
          <p className="text-sm font-semibold">Generate Workflow Automation With AI</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
            <input className="input" value={assistantPrompt} onChange={(e) => setAssistantPrompt(e.target.value)} placeholder="When customer asks price send price list and tag lead" />
            <button type="button" className="btn-brand px-4 py-2 text-sm" disabled={creatingFlow} onClick={() => void createFlow(aiPromptToPayload(assistantPrompt), "AI-generated workflow activated.")}>Start Now</button>
          </div>
        </div>
      </section>

      {showWizard ? (
        <section className="glass-card mt-4 p-4">
          <div className="flex items-center justify-between"><h3 className="text-lg font-bold">Guided Workflow Builder</h3><button type="button" className="btn-ghost px-3 py-1 text-xs" onClick={() => setShowWizard(false)}>Proceed Later</button></div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className={`rounded-full border px-3 py-1 ${wizardStep === 1 ? "border-cyan-300/70 bg-cyan-500/10 text-cyan-100" : "border-white/20 text-white/70"}`}>Step 1 - Goal</span>
            <span className="text-white/40">-&gt;</span>
            <span className={`rounded-full border px-3 py-1 ${wizardStep === 2 ? "border-cyan-300/70 bg-cyan-500/10 text-cyan-100" : "border-white/20 text-white/70"}`}>Step 2 - Configure</span>
          </div>
          {wizardStep === 1 ? (
            <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-5">
              {WIZARD_GOALS.map((goal) => (
                <button key={goal} type="button" className={`rounded-xl border p-3 text-left ${wizardGoal === goal ? "border-cyan-300/70 bg-[#12203b]" : "border-white/10 bg-[#0c1529]"}`} onClick={() => setWizardGoal(goal)}>{goal.replace("_", " ")}</button>
              ))}
              <button type="button" className="btn-brand md:col-span-2 xl:col-span-5 px-4 py-2 text-sm" onClick={() => setWizardStep(2)}>Proceed</button>
            </div>
          ) : (
            <div className="mt-3 space-y-3">
              {wizardGoal === "pricing" ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <select className="input" value={wizardPricingAction} onChange={(e) => setWizardPricingAction(e.target.value as "send_price" | "qualify" | "discount")}>
                    <option value="send_price">Send price list</option>
                    <option value="qualify">Ask qualifying questions</option>
                    <option value="discount">Offer discount</option>
                  </select>
                  <input className="input" value={wizardKeyword} onChange={(e) => setWizardKeyword(e.target.value)} placeholder="Keyword to detect (e.g. price)" />
                </div>
              ) : null}

              {wizardGoal === "follow_up" ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <input className="input" type="number" min={1} value={wizardFollowHours} onChange={(e) => setWizardFollowHours(e.target.value)} placeholder="Follow-up after hours" />
                  <input className="input" value={wizardResponse} onChange={(e) => setWizardResponse(e.target.value)} placeholder="Follow-up message" />
                </div>
              ) : null}

              {wizardGoal === "custom" ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <input className="input" value={wizardKeyword} onChange={(e) => setWizardKeyword(e.target.value)} placeholder="Keyword to detect" />
                  <input className="input" value={wizardResponse} onChange={(e) => setWizardResponse(e.target.value)} placeholder="Response message" />
                </div>
              ) : null}

              <div className="flex gap-2">
                <button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={() => setWizardStep(1)}>Proceed Back</button>
                <button
                  type="button"
                  className="btn-brand px-4 py-2 text-sm"
                  disabled={creatingFlow}
                  onClick={() => {
                    let payload: CreateFlowPayload;
                    if (wizardGoal === "support") {
                      payload = templatePayload("support_routing");
                    } else if (wizardGoal === "follow_up") {
                      payload = templatePayload("follow_up");
                      payload.triggerConfig = { ...payload.triggerConfig, inactivityHours: Number(wizardFollowHours) || 24 };
                      payload.nodes = chain([
                        { nodeKey: "trigger_manual", nodeType: "trigger", label: "Manual trigger" },
                        { nodeKey: "delay_followup", nodeType: "delay", label: `Wait ${wizardFollowHours || "24"} hours`, config: { delaySeconds: normalizeHoursToSeconds(wizardFollowHours) } },
                        { nodeKey: "act_followup", nodeType: "action", label: "Send follow-up", config: { actionType: "send_message", message: wizardResponse || "Following up on your query." } },
                      ]);
                    } else if (wizardGoal === "qualify") {
                      payload = templatePayload("lead_capture");
                    } else if (wizardGoal === "custom") {
                      payload = {
                        name: "Custom Guided Workflow",
                        description: "Created from guided setup.",
                        triggerType: "message_received",
                        triggerConfig: { source: "guided_custom" },
                        isActive: true,
                        nodes: chain([
                          { nodeKey: "trigger_message", nodeType: "trigger", label: "Customer message received" },
                          { nodeKey: "cond_custom", nodeType: "condition", label: `Detect \"${wizardKeyword || "price"}\"`, config: { field: "message", operator: "contains", value: wizardKeyword || "price" } },
                          { nodeKey: "act_custom", nodeType: "action", label: "Send response", config: { actionType: "send_message", message: wizardResponse || "Thanks for your message." } },
                        ]),
                      };
                    } else {
                      payload = wizardPricingAction === "discount" ? templatePayload("discount_offer") : templatePayload("lead_capture");
                      if (wizardPricingAction === "send_price") {
                        payload = {
                          name: "Pricing Response Workflow",
                          description: "Respond to pricing inquiries instantly.",
                          triggerType: "message_received",
                          triggerConfig: { source: "guided_pricing" },
                          isActive: true,
                          nodes: chain([
                            { nodeKey: "trigger_message", nodeType: "trigger", label: "Customer message received" },
                            { nodeKey: "cond_price", nodeType: "condition", label: `Detect \"${wizardKeyword || "price"}\"`, config: { field: "message", operator: "contains", value: wizardKeyword || "price" } },
                            { nodeKey: "act_price", nodeType: "action", label: "Send price response", config: { actionType: "send_message", message: wizardResponse || "Here is our latest price list." } },
                          ]),
                        };
                      }
                    }
                    void createFlow(payload, "Guided workflow activated.");
                  }}
                >
                  {creatingFlow ? "Setting things up..." : "Launch Workflow"}
                </button>
              </div>
            </div>
          )}
        </section>
      ) : null}

      <section className="mt-4 grid gap-4 xl:grid-cols-12">
        <article className="glass-card xl:col-span-4">
          <div className="border-b border-white/10 p-4"><h2 className="text-lg font-bold">Workflow Automation</h2></div>
          <div className="max-h-[620px] overflow-y-auto p-3">
            {loadingFlows ? <p className="text-sm muted">Preparing your workspace...</p> : null}
            {!loadingFlows && flows.length === 0 ? (
              <div className="rounded-xl border border-dashed border-cyan-300/40 bg-[#0c1529] p-4 text-sm">
                <p className="font-semibold">Your AI workforce is ready. Start your first interaction to activate your system.</p>
                <p className="mt-1 text-xs text-white/70">Test your AI employee or connect a channel to begin.</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" className="btn-brand px-3 py-2 text-xs" onClick={() => templatesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>Add & Activate</button>
                  <button type="button" className="btn-ghost px-3 py-2 text-xs" onClick={() => setShowWizard(true)}>Launch Custom Workflow</button>
                </div>
              </div>
            ) : null}
            {flows.map((flow) => (
              <button key={flow.id} type="button" className={`mb-2 w-full rounded-xl border px-3 py-3 text-left ${selectedFlowId === flow.id ? "border-cyan-300/60 bg-[#12203b]" : "border-white/10 bg-[#0c1529] hover:border-cyan-300/30"}`} onClick={() => setSelectedFlowId(flow.id)}>
                <p className="text-sm font-semibold">{flow.name}</p>
                <p className="mt-1 text-xs text-white/70">{flow.description || "No description"}</p>
                <p className="mt-1 text-[11px] text-white/50">{triggerMeta(flow.triggerType)?.label || flow.triggerType} • Nodes: {flow.nodeCount}</p>
              </button>
            ))}
          </div>
        </article>

        <article className="glass-card xl:col-span-5">
          <div className="border-b border-white/10 p-4"><h2 className="text-lg font-bold">Workflow Builder</h2><p className="mt-1 text-xs text-white/70">Built for real business workflows. Move from trigger to action without breaking momentum.</p></div>
          <div className="space-y-3 p-4">
            {loadingDetail ? <p className="text-sm muted">Preparing your workspace...</p> : null}
            {!loadingDetail && !flowDetail ? <p className="text-sm muted">Select a workflow to review and activate.</p> : null}
            {flowDetail ? (
              <>
                <div className="grid gap-2 sm:grid-cols-2"><input className="input" value={flowDetail.name} onChange={(e) => setFlowDetail({ ...flowDetail, name: e.target.value })} /><input className="input" value={flowDetail.description ?? ""} onChange={(e) => setFlowDetail({ ...flowDetail, description: e.target.value })} /></div>
                <div className={`rounded-xl border p-3 ${activeStep === 1 ? "border-cyan-300/60 bg-[#12203b]" : "border-white/10 bg-[#0c1529]"}`}><p className="text-sm font-semibold">Step 1 — Choose Trigger</p><select className="input mt-2" value={flowDetail.triggerType} onChange={(e) => { setFlowDetail({ ...flowDetail, triggerType: e.target.value }); setActiveStep(2); }}>{TRIGGERS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}</select><p className="mt-2 text-xs text-white/70">{triggerMeta(flowDetail.triggerType)?.help ?? "Choose trigger."}</p></div>
                <div className={`rounded-xl border p-3 ${activeStep === 2 ? "border-cyan-300/60 bg-[#12203b]" : "border-white/10 bg-[#0c1529]"}`}><p className="text-sm font-semibold">Step 2 — Add Condition</p><div className="mt-2 grid gap-2 sm:grid-cols-2"><select className="input" value={conditionOperator} onChange={(e) => setConditionOperator(e.target.value)}><option value="contains">contains</option><option value="equals">equals</option><option value="starts_with">starts with</option><option value="ends_with">ends with</option></select><input className="input" value={conditionKeyword} onChange={(e) => setConditionKeyword(e.target.value)} /><button type="button" className="btn-ghost sm:col-span-2 px-3 py-2 text-xs" onClick={() => { addDraftNode({ nodeKey: key("condition"), nodeType: "condition", label: `Detect \"${conditionKeyword}\"`, config: { field: "message", operator: conditionOperator, value: conditionKeyword } }); setActiveStep(3); setStatus("Condition added to draft."); }}>Add Condition</button></div></div>
                <div className={`rounded-xl border p-3 ${activeStep === 3 ? "border-cyan-300/60 bg-[#12203b]" : "border-white/10 bg-[#0c1529]"}`}><p className="text-sm font-semibold">Step 3 — Select Action</p><div className="mt-2 grid gap-2 sm:grid-cols-2"><select className="input" value={actionType} onChange={(e) => setActionType(e.target.value)}><option value="send_message">Send message</option><option value="tag_contact">Tag contact</option><option value="notify_team">Notify team</option><option value="offer_discount">Offer discount</option><option value="send_slots">Send slots</option></select>{actionType === "tag_contact" ? <input className="input" value={actionTag} onChange={(e) => setActionTag(e.target.value)} /> : <input className="input" value={actionMessage} onChange={(e) => setActionMessage(e.target.value)} />}<button type="button" className="btn-ghost sm:col-span-2 px-3 py-2 text-xs" onClick={() => { addDraftNode({ nodeKey: key("action"), nodeType: "action", label: actionType === "tag_contact" ? "Tag contact" : "Send action", config: actionType === "tag_contact" ? { actionType, tag: actionTag } : { actionType, message: actionMessage } }); setActiveStep(4); setStatus("Action added to draft."); }}>Add Action</button></div></div>
                <div className={`rounded-xl border p-3 ${activeStep === 4 ? "border-cyan-300/60 bg-[#12203b]" : "border-white/10 bg-[#0c1529]"}`}><p className="text-sm font-semibold">Step 4 — Optional Delay</p><div className="mt-2 grid gap-2 sm:grid-cols-2"><input className="input" type="number" min={0} value={delayHours} onChange={(e) => setDelayHours(e.target.value)} /><button type="button" className="btn-ghost px-3 py-2 text-xs" onClick={() => { addDraftNode({ nodeKey: key("delay"), nodeType: "delay", label: `Wait ${delayHours || "1"} hour(s)`, config: { delaySeconds: normalizeHoursToSeconds(delayHours) } }); setActiveStep(5); setStatus("Delay added to draft."); }}>Add Delay</button></div></div>
                <div className={`rounded-xl border p-3 ${activeStep === 5 ? "border-cyan-300/60 bg-[#12203b]" : "border-white/10 bg-[#0c1529]"}`}><p className="text-sm font-semibold">Step 5 — Activate Workflow</p><label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" checked={flowDetail.isActive} onChange={(e) => setFlowDetail({ ...flowDetail, isActive: e.target.checked })} /> Keep workflow active</label><button type="button" className="btn-brand mt-3 px-4 py-2 text-sm" disabled={savingFlow} onClick={() => void saveFlow()}>{savingFlow ? "Saving..." : "Save Workflow"}</button></div>
                <div className="rounded-xl border border-white/10 bg-[#0c1529] p-3"><p className="text-sm font-semibold">Automation Logic</p>{logicLines.length === 0 ? <p className="mt-2 text-xs text-white/70">Customer message received ? Add condition ? Select action ? Activate</p> : <div className="mt-2 space-y-1 text-xs">{logicLines.map((line, i) => <p key={`${line}-${i}`}>{line}{i < logicLines.length - 1 ? " ?" : ""}</p>)}</div>}</div>
                <details className="rounded-xl border border-white/10 bg-[#0c1529] p-3"><summary className="cursor-pointer text-sm font-semibold">Advanced Node Editor</summary><div className="mt-3 grid gap-2 sm:grid-cols-2"><input className="input" placeholder="Node key" value={nodeKey} onChange={(e) => setNodeKey(e.target.value)} /><select className="input" value={nodeType} onChange={(e) => setNodeType(e.target.value as NodeType)}><option value="trigger">Trigger</option><option value="condition">Condition</option><option value="action">Action</option><option value="delay">Delay</option><option value="ai_decision">AI Decision</option></select><input className="input sm:col-span-2" placeholder="Node label" value={nodeLabel} onChange={(e) => setNodeLabel(e.target.value)} /><input className="input sm:col-span-2" placeholder="Next node key (optional)" value={nodeNextKey} onChange={(e) => setNodeNextKey(e.target.value)} /><textarea className="input sm:col-span-2 min-h-[120px]" value={nodeConfigText} onChange={(e) => setNodeConfigText(e.target.value)} /><button type="button" className="btn-ghost sm:col-span-2 px-3 py-2 text-sm" onClick={() => { if (!nodeKey.trim() || !nodeLabel.trim()) return setError("Node key and label are required."); addDraftNode({ nodeKey: nodeKey.trim(), nodeType, label: nodeLabel.trim(), config: safeJsonParse(nodeConfigText), nextNodeKey: nodeNextKey.trim() || null }); setStatus("Advanced node added."); setNodeKey(""); setNodeLabel(""); setNodeNextKey(""); setNodeConfigText("{}"); }}>Add Node</button></div></details>
              </>
            ) : null}
          </div>
        </article>

        <article className="glass-card xl:col-span-3">
          <div className="border-b border-white/10 p-4"><h2 className="text-lg font-bold">Test Your Automation</h2><p className="mt-1 text-xs text-white/70">Example: \"What is your price?\"</p></div>
          <div className="space-y-3 p-4">
            <textarea className="input min-h-[140px]" value={simulateMessage} onChange={(e) => setSimulateMessage(e.target.value)} placeholder='\"What is your price?\"' />
            <button type="button" className="btn-brand w-full px-4 py-2 text-sm" disabled={simulateLoading || !flowDetail} onClick={() => void runSimulation()}>{simulateLoading ? "Running..." : "Run Simulation"}</button>
            {simulation ? <div className="rounded-xl border border-white/10 bg-[#0c1529] p-3 text-xs"><p><strong>Workflow Triggered:</strong> {flowDetail?.name || simulation.flowId}</p><p className="mt-1"><strong>Actions Executed:</strong> {simActions.length ? simActions.join(" ? ") : "No action steps"}</p><p className="mt-1"><strong>Final Response:</strong> {simulation.actionOutput ?? "No final response"}</p><p className="mt-1"><strong>Path:</strong> {simulation.recommendedPath}</p><p className="mt-1"><strong>Lead:</strong> {simulation.leadScore} ({simulation.purchaseIntent})</p></div> : null}
            {status ? <p className="text-xs text-emerald-300">{status}</p> : null}
            {error ? <p className="text-xs text-red-300">{error}</p> : null}
          </div>
        </article>
      </section>
    </DashboardShell>
  );
}

