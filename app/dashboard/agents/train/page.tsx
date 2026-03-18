"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";

type AgentListItem = {
  id: string;
  displayName: string;
  roleKey: string;
  roleLabel: string;
  monthlyPrice: number;
  status: string;
  isActive: boolean;
  tone: string;
  createdAt: string;
  channels: Array<{ platform: string; isActive: boolean }>;
};

function statusClass(status: string) {
  if (status === "online" || status === "active") {
    return "border-emerald-400/45 bg-emerald-500/10 text-emerald-200";
  }
  if (status === "training") {
    return "border-amber-400/45 bg-amber-500/10 text-amber-200";
  }
  return "border-slate-400/45 bg-slate-500/10 text-slate-200";
}

export default function TrainEmployeesIndexPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [agents, setAgents] = useState<AgentListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      const context = await loadClientCompanyContext();
      if (!active) {
        return;
      }
      if (!context?.companyId) {
        setError("Workspace context not found. Complete signup first.");
        setLoading(false);
        return;
      }
      setHeaders(buildClientScopeHeaders(context));
    };

    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const loadAgents = async () => {
    if (!headers) {
      return;
    }
    setLoading(true);
    const response = await fetch("/api/agents/list", { headers });
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Failed to load AI employees.");
      setLoading(false);
      return;
    }
    const payload = (await response.json()) as { data: AgentListItem[] };
    setAgents(payload.data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    if (!headers) {
      return;
    }

    let active = true;
    void (async () => {
      await loadAgents();
      if (!active) {
        return;
      }
    })();
    return () => {
      active = false;
    };
  }, [headers]);

  const updateAgentLifecycle = async (agentId: string, action: "activate" | "pause" | "terminate") => {
    if (!headers) {
      return;
    }
    setActionLoading((prev) => ({ ...prev, [agentId]: true }));
    setError(null);

    const response = await fetch(`/api/agents/${agentId}/status`, {
      method: "PATCH",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Failed to update employee lifecycle status.");
      setActionLoading((prev) => ({ ...prev, [agentId]: false }));
      return;
    }

    await loadAgents();
    setActionLoading((prev) => ({ ...prev, [agentId]: false }));
  };

  return (
    <DashboardShell
      title="Train Employees"
      description="Upload your business knowledge so your AI understands your services."
      actions={
        <Link href="/dashboard/agents/new" className="btn-brand px-3 py-2 text-xs font-semibold">
          Add & Activate Employee
        </Link>
      }
    >
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }).map((_, index) => (
              <article key={`agent-skeleton-${index}`} className="glass-card h-44 animate-pulse" />
            ))
          : null}

        {!loading && agents.length === 0 ? (
          <article className="glass-card p-6 md:col-span-2 xl:col-span-3">
            <p className="text-sm muted">Your AI workforce is ready. Start your first interaction to activate your system.</p>
            <p className="mt-2 text-xs muted">Test your AI employee or connect a channel to begin.</p>
            <Link href="/dashboard/agents/new" className="btn-brand mt-4 inline-flex px-4 py-2 text-sm">
              Add & Activate Employee
            </Link>
          </article>
        ) : null}

        {!loading
          ? agents.map((agent) => (
              <article key={agent.id} className="glass-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">{agent.displayName}</h2>
                    <p className="mt-1 text-xs uppercase tracking-[0.12em] text-blue-200">{agent.roleLabel}</p>
                  </div>
                  <span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusClass(agent.status)}`}>
                    {agent.status.toUpperCase()}
                  </span>
                </div>

                <p className="mt-3 text-sm muted">Tone: {agent.tone}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {agent.channels.length === 0 ? (
                    <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[10px] text-white/70">
                      No channels assigned
                    </span>
                  ) : (
                    agent.channels.map((channel) => (
                      <span
                        key={`${agent.id}-${channel.platform}`}
                        className={`rounded-full border px-2.5 py-1 text-[10px] ${
                          channel.isActive
                            ? "border-cyan-300/45 bg-cyan-500/10 text-cyan-100"
                            : "border-white/15 bg-white/5 text-white/70"
                        }`}
                      >
                        {channel.platform}
                      </span>
                    ))
                  )}
                </div>

                <div className="mt-5 flex gap-2">
                  <Link href={`/dashboard/agents/${agent.id}/train`} className="btn-brand inline-flex px-4 py-2 text-sm">
                    Open Training
                  </Link>
                  <Link href={`/dashboard/agents/${agent.id}/train?tab=coach`} className="btn-ghost inline-flex px-4 py-2 text-sm">
                    Test / Coach
                  </Link>
                </div>

                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    className="btn-ghost px-3 py-2 text-xs"
                    disabled={Boolean(actionLoading[agent.id])}
                    onClick={() => void updateAgentLifecycle(agent.id, "activate")}
                  >
                    {actionLoading[agent.id] ? "..." : "Activate"}
                  </button>
                  <button
                    type="button"
                    className="btn-ghost px-3 py-2 text-xs"
                    disabled={Boolean(actionLoading[agent.id])}
                    onClick={() => void updateAgentLifecycle(agent.id, "pause")}
                  >
                    {actionLoading[agent.id] ? "..." : "Pause"}
                  </button>
                  <button
                    type="button"
                    className="rounded-lg border border-red-400/35 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-200 transition hover:border-red-300/60 hover:bg-red-500/15"
                    disabled={Boolean(actionLoading[agent.id])}
                    onClick={() => void updateAgentLifecycle(agent.id, "terminate")}
                  >
                    {actionLoading[agent.id] ? "..." : "Terminate"}
                  </button>
                </div>
              </article>
            ))
          : null}
      </section>

      {error ? <p className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
    </DashboardShell>
  );
}
