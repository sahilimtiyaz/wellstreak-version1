"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";

type NodeType = "trigger" | "condition" | "action" | "delay" | "ai_decision";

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

type FlowDetail = {
  id: string;
  name: string;
  description: string | null;
  triggerType: string;
  triggerConfig: Record<string, unknown>;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  nodes: Array<{
    id: string;
    nodeKey: string;
    nodeType: NodeType;
    label: string;
    positionX: number;
    positionY: number;
    config: Record<string, unknown>;
    nextNodeKey: string | null;
    createdAt: string;
  }>;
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

function safeJsonParse(value: string): Record<string, unknown> {
  if (!value.trim()) {
    return {};
  }
  try {
    const parsed = JSON.parse(value);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return {};
  } catch {
    return {};
  }
}

export default function AutomationPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [flows, setFlows] = useState<FlowListItem[]>([]);
  const [selectedFlowId, setSelectedFlowId] = useState("");
  const [flowDetail, setFlowDetail] = useState<FlowDetail | null>(null);
  const [loadingFlows, setLoadingFlows] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [creatingFlow, setCreatingFlow] = useState(false);
  const [savingFlow, setSavingFlow] = useState(false);
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [simulateMessage, setSimulateMessage] = useState("");
  const [simulateLoading, setSimulateLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [newFlowName, setNewFlowName] = useState("");
  const [newFlowDescription, setNewFlowDescription] = useState("");
  const [newFlowTriggerType, setNewFlowTriggerType] = useState("message_received");

  const [nodeKey, setNodeKey] = useState("");
  const [nodeType, setNodeType] = useState<NodeType>("trigger");
  const [nodeLabel, setNodeLabel] = useState("");
  const [nodeConfigText, setNodeConfigText] = useState("{}");
  const [nodeNextKey, setNodeNextKey] = useState("");

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const context = await loadClientCompanyContext();
      if (!active || !context?.companyId) {
        return;
      }
      const nextHeaders = buildClientScopeHeaders(context);
      if (!nextHeaders) {
        return;
      }
      setHeaders(nextHeaders);
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const loadFlows = async (nextHeaders: Record<string, string>) => {
    setLoadingFlows(true);
    const response = await fetch("/api/automation/flows", {
      headers: nextHeaders,
      cache: "no-store",
    });
    if (!response.ok) {
      setLoadingFlows(false);
      return;
    }
    const payload = (await response.json().catch(() => null)) as { data?: FlowListItem[] } | null;
    const next = payload?.data ?? [];
    setFlows(next);
    if (!selectedFlowId && next[0]?.id) {
      setSelectedFlowId(next[0].id);
    } else if (selectedFlowId && !next.some((flow) => flow.id === selectedFlowId)) {
      setSelectedFlowId(next[0]?.id ?? "");
    }
    setLoadingFlows(false);
  };

  const loadFlowDetail = async (nextHeaders: Record<string, string>, flowId: string) => {
    setLoadingDetail(true);
    const response = await fetch(`/api/automation/flows/${flowId}`, {
      headers: nextHeaders,
      cache: "no-store",
    });
    if (!response.ok) {
      setLoadingDetail(false);
      return;
    }
    const payload = (await response.json().catch(() => null)) as { data?: FlowDetail } | null;
    setFlowDetail(payload?.data ?? null);
    setLoadingDetail(false);
  };

  useEffect(() => {
    if (!headers) {
      return;
    }
    void loadFlows(headers);
    const interval = setInterval(() => {
      void loadFlows(headers);
    }, 20_000);
    return () => clearInterval(interval);
  }, [headers]);

  useEffect(() => {
    if (!headers || !selectedFlowId) {
      setFlowDetail(null);
      return;
    }
    void loadFlowDetail(headers, selectedFlowId);
  }, [headers, selectedFlowId]);

  const addNodeDraft = () => {
    if (!flowDetail) {
      return;
    }
    const key = nodeKey.trim();
    const label = nodeLabel.trim();
    if (!key || !label) {
      setError("Node key and label are required.");
      return;
    }
    const config = safeJsonParse(nodeConfigText);
    const nextNodes = [
      ...flowDetail.nodes,
      {
        id: `draft-${Date.now()}`,
        nodeKey: key,
        nodeType,
        label,
        positionX: 0,
        positionY: 0,
        config,
        nextNodeKey: nodeNextKey.trim() || null,
        createdAt: new Date().toISOString(),
      },
    ];
    setFlowDetail({ ...flowDetail, nodes: nextNodes });
    setNodeKey("");
    setNodeLabel("");
    setNodeNextKey("");
    setNodeConfigText("{}");
    setStatus("Node added to draft. Save flow to persist.");
    setError(null);
  };

  const createFlow = async () => {
    if (!headers || !newFlowName.trim()) {
      return;
    }
    setCreatingFlow(true);
    setStatus(null);
    setError(null);

    const response = await fetch("/api/automation/flows", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: newFlowName.trim(),
        description: newFlowDescription.trim(),
        triggerType: newFlowTriggerType,
        triggerConfig: {},
        isActive: true,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(payload?.error?.message ?? "Failed to create automation flow.");
      setCreatingFlow(false);
      return;
    }

    const payload = (await response.json().catch(() => null)) as { data?: { id?: string } } | null;
    const flowId = payload?.data?.id ?? "";
    setStatus("Automation flow created.");
    setNewFlowName("");
    setNewFlowDescription("");
    setCreatingFlow(false);
    await loadFlows(headers);
    if (flowId) {
      setSelectedFlowId(flowId);
      await loadFlowDetail(headers, flowId);
    }
  };

  const saveFlow = async () => {
    if (!headers || !flowDetail) {
      return;
    }
    setSavingFlow(true);
    setStatus(null);
    setError(null);
    const response = await fetch(`/api/automation/flows/${flowDetail.id}`, {
      method: "PATCH",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: flowDetail.name,
        description: flowDetail.description,
        triggerType: flowDetail.triggerType,
        triggerConfig: flowDetail.triggerConfig,
        isActive: flowDetail.isActive,
        nodes: flowDetail.nodes.map((node) => ({
          nodeKey: node.nodeKey,
          nodeType: node.nodeType,
          label: node.label,
          positionX: node.positionX,
          positionY: node.positionY,
          config: node.config,
          nextNodeKey: node.nextNodeKey,
        })),
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(payload?.error?.message ?? "Failed to save flow.");
      setSavingFlow(false);
      return;
    }

    setStatus("Flow saved.");
    setSavingFlow(false);
    await Promise.all([loadFlows(headers), loadFlowDetail(headers, flowDetail.id)]);
  };

  const runSimulation = async () => {
    if (!headers || !flowDetail || !simulateMessage.trim()) {
      return;
    }
    setSimulateLoading(true);
    setSimulation(null);
    setError(null);
    const response = await fetch("/api/automation/simulate", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        flowId: flowDetail.id,
        message: simulateMessage.trim(),
        channel: "webchat",
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(payload?.error?.message ?? "Simulation failed.");
      setSimulateLoading(false);
      return;
    }
    const payload = (await response.json().catch(() => null)) as { data?: SimulationResult } | null;
    setSimulation(payload?.data ?? null);
    setSimulateLoading(false);
    setStatus("Simulation completed.");
  };

  const nodeSummary = useMemo(() => {
    if (!flowDetail) {
      return { trigger: 0, condition: 0, action: 0, delay: 0, ai_decision: 0 };
    }
    return flowDetail.nodes.reduce(
      (acc, node) => {
        acc[node.nodeType] += 1;
        return acc;
      },
      { trigger: 0, condition: 0, action: 0, delay: 0, ai_decision: 0 } as Record<NodeType, number>,
    );
  }, [flowDetail]);

  return (
    <DashboardShell
      title="Automation"
      description="Visual workflow builder for trigger-condition-action logic with AI decision nodes."
    >
      <section className="grid gap-4 xl:grid-cols-12">
        <article className="glass-card xl:col-span-4">
          <div className="border-b border-white/10 p-4">
            <h2 className="font-[var(--font-space-grotesk)] text-lg font-bold">Automation Flows</h2>
            <p className="mt-1 text-xs text-white/70">Create structured business workflows.</p>
          </div>
          <div className="space-y-2 p-4">
            <input className="input" placeholder="Flow name" value={newFlowName} onChange={(event) => setNewFlowName(event.target.value)} />
            <input
              className="input"
              placeholder="Description"
              value={newFlowDescription}
              onChange={(event) => setNewFlowDescription(event.target.value)}
            />
            <select className="input" value={newFlowTriggerType} onChange={(event) => setNewFlowTriggerType(event.target.value)}>
              <option value="message_received">Message Received</option>
              <option value="contact_tagged">Contact Tagged</option>
              <option value="lead_score_changed">Lead Score Changed</option>
              <option value="manual">Manual Trigger</option>
            </select>
            <button type="button" className="btn-brand w-full px-4 py-2 text-sm" disabled={creatingFlow} onClick={() => void createFlow()}>
              {creatingFlow ? "Creating..." : "Create Flow"}
            </button>
          </div>
          <div className="max-h-[420px] overflow-y-auto border-t border-white/10 p-2">
            {loadingFlows ? <p className="px-2 py-3 text-sm muted">Loading flows...</p> : null}
            {!loadingFlows && flows.length === 0 ? <p className="px-2 py-3 text-sm muted">No flows yet.</p> : null}
            {flows.map((flow) => (
              <button
                key={flow.id}
                type="button"
                className={`mb-2 w-full rounded-xl border px-3 py-3 text-left ${
                  selectedFlowId === flow.id
                    ? "border-cyan-300/60 bg-[#12203b]"
                    : "border-white/10 bg-[#0c1529] hover:border-cyan-300/30"
                }`}
                onClick={() => setSelectedFlowId(flow.id)}
              >
                <p className="text-sm font-semibold">{flow.name}</p>
                <p className="mt-1 text-xs text-white/70">Nodes: {flow.nodeCount}</p>
                <p className="mt-1 text-[11px] text-white/50">{flow.isActive ? "Active" : "Paused"}</p>
              </button>
            ))}
          </div>
        </article>

        <article className="glass-card xl:col-span-5">
          <div className="border-b border-white/10 p-4">
            <h2 className="font-[var(--font-space-grotesk)] text-lg font-bold">Workflow Builder</h2>
            <p className="mt-1 text-xs text-white/70">Trigger → Condition → Action → Delay → AI Decision</p>
          </div>
          <div className="space-y-4 p-4">
            {loadingDetail ? <p className="text-sm muted">Loading flow...</p> : null}
            {!loadingDetail && !flowDetail ? <p className="text-sm muted">Select a flow to build nodes.</p> : null}
            {flowDetail ? (
              <>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    className="input"
                    value={flowDetail.name}
                    onChange={(event) => setFlowDetail((prev) => (prev ? { ...prev, name: event.target.value } : prev))}
                    placeholder="Flow name"
                  />
                  <select
                    className="input"
                    value={flowDetail.triggerType}
                    onChange={(event) => setFlowDetail((prev) => (prev ? { ...prev, triggerType: event.target.value } : prev))}
                  >
                    <option value="message_received">Message Received</option>
                    <option value="contact_tagged">Contact Tagged</option>
                    <option value="lead_score_changed">Lead Score Changed</option>
                    <option value="manual">Manual Trigger</option>
                  </select>
                  <input
                    className="input sm:col-span-2"
                    value={flowDetail.description ?? ""}
                    onChange={(event) =>
                      setFlowDetail((prev) => (prev ? { ...prev, description: event.target.value } : prev))
                    }
                    placeholder="Flow description"
                  />
                </div>

                <div className="rounded-xl border border-white/10 bg-[#0c1529] p-3">
                  <p className="text-xs text-white/70">Node Summary</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
                    <span>Trigger: {nodeSummary.trigger}</span>
                    <span>Condition: {nodeSummary.condition}</span>
                    <span>Action: {nodeSummary.action}</span>
                    <span>Delay: {nodeSummary.delay}</span>
                    <span>AI Decision: {nodeSummary.ai_decision}</span>
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#0c1529] p-3">
                  <p className="text-sm font-semibold">Add Node</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    <input className="input" placeholder="Node key (unique)" value={nodeKey} onChange={(event) => setNodeKey(event.target.value)} />
                    <select className="input" value={nodeType} onChange={(event) => setNodeType(event.target.value as NodeType)}>
                      <option value="trigger">Trigger</option>
                      <option value="condition">Condition</option>
                      <option value="action">Action</option>
                      <option value="delay">Delay</option>
                      <option value="ai_decision">AI Decision</option>
                    </select>
                    <input className="input sm:col-span-2" placeholder="Node label" value={nodeLabel} onChange={(event) => setNodeLabel(event.target.value)} />
                    <input className="input sm:col-span-2" placeholder="Next node key (optional)" value={nodeNextKey} onChange={(event) => setNodeNextKey(event.target.value)} />
                    <textarea
                      className="input sm:col-span-2 min-h-[120px]"
                      value={nodeConfigText}
                      onChange={(event) => setNodeConfigText(event.target.value)}
                      placeholder='Node config JSON (example: {"operator":"contains","field":"message","value":"price","trueNextNodeKey":"offer_discount"})'
                    />
                    <button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={addNodeDraft}>
                      Add Node to Draft
                    </button>
                    <button type="button" className="btn-brand px-3 py-2 text-sm" disabled={savingFlow} onClick={() => void saveFlow()}>
                      {savingFlow ? "Saving..." : "Save Flow"}
                    </button>
                  </div>
                </div>

                <div className="max-h-[280px] space-y-2 overflow-y-auto rounded-xl border border-white/10 bg-[#0c1529] p-3">
                  {flowDetail.nodes.length === 0 ? <p className="text-xs text-white/60">No nodes configured yet.</p> : null}
                  {flowDetail.nodes.map((node) => (
                    <div key={node.id} className="rounded-lg border border-white/10 bg-[#12203b] p-3">
                      <p className="text-sm font-semibold">
                        {node.nodeType} • {node.label}
                      </p>
                      <p className="mt-1 text-xs text-white/70">node_key: {node.nodeKey}</p>
                      <p className="mt-1 text-xs text-white/70">next_node_key: {node.nextNodeKey ?? "none"}</p>
                      <pre className="mt-2 overflow-x-auto text-[11px] text-cyan-100">{JSON.stringify(node.config ?? {}, null, 2)}</pre>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </article>

        <article className="glass-card xl:col-span-3">
          <div className="border-b border-white/10 p-4">
            <h2 className="font-[var(--font-space-grotesk)] text-lg font-bold">Simulation</h2>
            <p className="mt-1 text-xs text-white/70">Test flow behavior with real message samples.</p>
          </div>
          <div className="space-y-3 p-4">
            <textarea
              className="input min-h-[140px]"
              value={simulateMessage}
              onChange={(event) => setSimulateMessage(event.target.value)}
              placeholder='Example: "What is your price and can I get discount?"'
            />
            <button
              type="button"
              className="btn-brand w-full px-4 py-2 text-sm"
              disabled={simulateLoading || !flowDetail}
              onClick={() => void runSimulation()}
            >
              {simulateLoading ? "Running..." : "Run Simulation"}
            </button>
            {simulation ? (
              <div className="rounded-xl border border-white/10 bg-[#0c1529] p-3 text-xs">
                <p><strong>Recommended Path:</strong> {simulation.recommendedPath}</p>
                <p><strong>Lead Score:</strong> {simulation.leadScore}</p>
                <p><strong>Purchase Intent:</strong> {simulation.purchaseIntent}</p>
                <p><strong>Escalate:</strong> {simulation.shouldEscalate ? "Yes" : "No"}</p>
                <p><strong>Action Output:</strong> {simulation.actionOutput ?? "No action output"}</p>
                <p className="mt-2 text-white/70">Trace steps: {simulation.trace.length}</p>
                <pre className="mt-2 max-h-[220px] overflow-auto text-[11px] text-cyan-100">
                  {JSON.stringify(simulation.trace, null, 2)}
                </pre>
              </div>
            ) : null}
            {status ? <p className="text-xs text-emerald-300">{status}</p> : null}
            {error ? <p className="text-xs text-red-300">{error}</p> : null}
          </div>
        </article>
      </section>
    </DashboardShell>
  );
}

