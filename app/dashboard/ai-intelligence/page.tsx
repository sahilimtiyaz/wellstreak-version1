"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";

type OverviewPayload = {
  summary: {
    activeEmployees: number;
    totalConversations: number;
    totalEscalations: number;
    avgResolutionRate: number;
    avgSatisfactionScore: number;
    avgPerformanceScore: number;
    pendingSuggestions: number;
    feedbackHealth: number;
  };
  performanceTable: Array<{
    agentId: string;
    employeeName: string;
    role: string;
    status: string;
    conversationsHandled: number;
    resolutionRate: number;
    escalations: number;
    customerSatisfactionScore: number;
    responseTimeMs: number;
    performanceScore: number;
    learningUpdates: number;
    metricPeriodStart: string | null;
    metricPeriodEnd: string | null;
    updatedAt: string;
  }>;
  suggestions: Array<{
    id: string;
    agentId: string | null;
    title: string;
    observation: string;
    suggestedUpdate: string;
    status: "pending" | "applied" | "ignored";
    metadata: Record<string, unknown>;
    createdAt: string;
    updatedAt: string;
    appliedAt: string | null;
  }>;
  learningSignals: Array<{
    eventType: string;
    count: number;
    avgSignal: number;
  }>;
  feedback: {
    helpful: number;
    notHelpful: number;
    total: number;
  };
};

function formatDate(value: string | null) {
  if (!value) {
    return "N/A";
  }
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

export default function AIIntelligencePage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applyingSuggestionId, setApplyingSuggestionId] = useState<string | null>(null);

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

  const loadOverview = async (nextHeaders: Record<string, string>) => {
    setLoading(true);
    const response = await fetch("/api/ai-intelligence/overview", {
      headers: nextHeaders,
      cache: "no-store",
    });
    if (!response.ok) {
      setLoading(false);
      return;
    }
    const payload = (await response.json().catch(() => null)) as { data?: OverviewPayload } | null;
    setOverview(payload?.data ?? null);
    setLoading(false);
  };

  useEffect(() => {
    if (!headers) {
      return;
    }
    void loadOverview(headers);
    const interval = setInterval(() => {
      void loadOverview(headers);
    }, 20_000);
    return () => clearInterval(interval);
  }, [headers]);

  const performanceHealth = useMemo(() => {
    const score = overview?.summary.avgPerformanceScore ?? 0;
    if (score >= 75) {
      return "Strong";
    }
    if (score >= 50) {
      return "Improving";
    }
    return "Needs Intervention";
  }, [overview]);

  const executeSuggestion = async (suggestionId: string, action: "apply" | "ignore") => {
    if (!headers) {
      return;
    }
    setApplyingSuggestionId(suggestionId);
    setStatus(null);
    setError(null);
    const response = await fetch(`/api/ai-intelligence/suggestions/${suggestionId}`, {
      method: "PATCH",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        action,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(payload?.error?.message ?? "Failed to update suggestion.");
      setApplyingSuggestionId(null);
      return;
    }

    setStatus(action === "apply" ? "Suggestion applied and synced to training layer." : "Suggestion ignored.");
    setApplyingSuggestionId(null);
    await loadOverview(headers);
  };

  return (
    <DashboardShell
      title="AI Intelligence"
      description="Self-improving employee layer with performance review, learning events, and manager-approved optimization."
    >
      {loading ? (
        <section className="grid gap-4 lg:grid-cols-3">
          <div className="glass-card h-40 animate-pulse" />
          <div className="glass-card h-40 animate-pulse" />
          <div className="glass-card h-40 animate-pulse" />
        </section>
      ) : null}

      {!loading && overview ? (
        <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
            <Metric title="Active Employees" value={overview.summary.activeEmployees} />
            <Metric title="Conversations Handled" value={overview.summary.totalConversations} />
            <Metric title="Escalations" value={overview.summary.totalEscalations} />
            <Metric title="Avg Resolution %" value={overview.summary.avgResolutionRate} />
            <Metric title="Avg Satisfaction" value={overview.summary.avgSatisfactionScore} />
            <Metric title="Performance Health" value={performanceHealth} />
          </section>

          <section className="mt-4 grid gap-4 xl:grid-cols-3">
            <article className="glass-card p-4 sm:p-5 xl:col-span-2">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Employee Performance Table</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full text-left text-xs">
                  <thead className="text-white/65">
                    <tr>
                      <th className="px-2 py-2">Employee</th>
                      <th className="px-2 py-2">Role</th>
                      <th className="px-2 py-2">Conversations</th>
                      <th className="px-2 py-2">Resolution %</th>
                      <th className="px-2 py-2">Escalations</th>
                      <th className="px-2 py-2">Satisfaction</th>
                      <th className="px-2 py-2">Score</th>
                      <th className="px-2 py-2">Updates</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.performanceTable.map((row) => (
                      <tr key={row.agentId} className="border-t border-white/10">
                        <td className="px-2 py-2 text-white">{row.employeeName}</td>
                        <td className="px-2 py-2">{row.role}</td>
                        <td className="px-2 py-2">{row.conversationsHandled}</td>
                        <td className="px-2 py-2">{row.resolutionRate}</td>
                        <td className="px-2 py-2">{row.escalations}</td>
                        <td className="px-2 py-2">{row.customerSatisfactionScore}</td>
                        <td className="px-2 py-2 text-cyan-200">{row.performanceScore}</td>
                        <td className="px-2 py-2">{row.learningUpdates}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="glass-card p-4 sm:p-5">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Learning Signals</h2>
              <div className="mt-3 space-y-2">
                {overview.learningSignals.length === 0 ? <p className="text-sm muted">No learning signals yet.</p> : null}
                {overview.learningSignals.slice(0, 12).map((signal) => (
                  <div key={signal.eventType} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2 text-xs">
                    <p className="font-semibold">{signal.eventType}</p>
                    <p className="mt-1 text-white/70">Count: {signal.count}</p>
                    <p className="text-white/70">Avg Signal Strength: {signal.avgSignal}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-xl border border-white/10 bg-[#0c1529] p-3 text-xs text-white/75">
                <p><strong>Feedback Health:</strong> {overview.summary.feedbackHealth}% helpful</p>
                <p><strong>Helpful:</strong> {overview.feedback.helpful}</p>
                <p><strong>Not helpful:</strong> {overview.feedback.notHelpful}</p>
              </div>
            </article>
          </section>

          <section className="mt-4">
            <article className="glass-card p-4 sm:p-5">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">AI Improvement Suggestions</h2>
              <p className="mt-1 text-sm muted">
                System-generated observations from real conversations. Apply to sync into manager coaching/training context.
              </p>
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                {overview.suggestions.length === 0 ? <p className="text-sm muted">No suggestions generated yet.</p> : null}
                {overview.suggestions.map((suggestion) => (
                  <article key={suggestion.id} className="rounded-xl border border-white/10 bg-[#0c1529] p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold">{suggestion.title}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] ${
                          suggestion.status === "pending"
                            ? "bg-amber-500/20 text-amber-200"
                            : suggestion.status === "applied"
                              ? "bg-emerald-500/20 text-emerald-200"
                              : "bg-slate-500/20 text-slate-200"
                        }`}
                      >
                        {suggestion.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-white/75"><strong>Observation:</strong> {suggestion.observation}</p>
                    <p className="mt-2 text-xs text-cyan-100"><strong>Suggested Update:</strong> {suggestion.suggestedUpdate}</p>
                    <p className="mt-2 text-[11px] text-white/50">Created: {formatDate(suggestion.createdAt)}</p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        className="btn-brand px-3 py-2 text-xs"
                        disabled={applyingSuggestionId === suggestion.id || suggestion.status === "applied"}
                        onClick={() => void executeSuggestion(suggestion.id, "apply")}
                      >
                        Apply Suggestion
                      </button>
                      <button
                        type="button"
                        className="btn-ghost px-3 py-2 text-xs"
                        disabled={applyingSuggestionId === suggestion.id || suggestion.status !== "pending"}
                        onClick={() => void executeSuggestion(suggestion.id, "ignore")}
                      >
                        Ignore
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              {status ? <p className="mt-3 text-xs text-emerald-300">{status}</p> : null}
              {error ? <p className="mt-3 text-xs text-red-300">{error}</p> : null}
            </article>
          </section>
        </>
      ) : null}
    </DashboardShell>
  );
}

function Metric(props: { title: string; value: string | number }) {
  return (
    <article className="glass-card p-4 sm:p-5">
      <p className="text-xs text-white/65">{props.title}</p>
      <p className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold">{props.value}</p>
    </article>
  );
}

