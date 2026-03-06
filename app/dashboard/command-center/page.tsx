"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";

type CommandCenterPayload = {
  executiveOverview: {
    conversationsToday: number;
    leadsDetected: number;
    highIntentCustomers: number;
    supportIssues: number;
    avgAiResponseTimeSeconds: number;
  };
  strategicInsights: Array<{
    id: string;
    type: "trend" | "risk" | "opportunity" | "recommendation";
    title: string;
    recommendation: string;
    signalStrength: number;
  }>;
  hotLeads: Array<{
    id: string;
    contactId: string | null;
    conversationId: string | null;
    customer: string;
    channel: "whatsapp" | "instagram" | "facebook" | "telegram" | "webchat";
    intentScore: number;
    recommendedAction: string;
    signals: string[];
    lastSeen: string | null;
  }>;
  employeeReviews: Array<{
    agentId: string;
    employeeName: string;
    role: string;
    conversationsHandled: number;
    leadSignalsDetected: number;
    resolutionRate: number;
    customerSatisfaction: number;
    escalations: number;
    responseTimeMs: number;
    performanceScore: number;
    strength: string;
    weakness: string;
    suggestion: string;
  }>;
  dailyReport: {
    generatedAt: string;
    text: string;
  };
  trends: {
    topChannel: "whatsapp" | "instagram" | "facebook" | "telegram" | "webchat" | "none";
    peakHours: string;
    topProductRequested: string;
    commonSupportIssue: string;
  };
  automationRecommendations: Array<{
    id: string;
    title: string;
    description: string;
    status: "pending" | "applied" | "ignored";
    createdAt: string;
  }>;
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

export default function CommandCenterPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [data, setData] = useState<CommandCenterPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<"pdf" | "csv" | null>(null);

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
    setError(null);
    const response = await fetch("/api/command-center/overview", {
      headers: nextHeaders,
      cache: "no-store",
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(payload?.error?.message ?? "Failed to load command center data.");
      setLoading(false);
      return;
    }
    const payload = (await response.json().catch(() => null)) as { data?: CommandCenterPayload } | null;
    setData(payload?.data ?? null);
    setLoading(false);
  };

  useEffect(() => {
    if (!headers) {
      return;
    }
    void loadOverview(headers);
    const interval = setInterval(() => {
      void loadOverview(headers);
    }, 30_000);
    return () => clearInterval(interval);
  }, [headers]);

  const applyRecommendation = async (id: string) => {
    if (!headers) {
      return;
    }
    setApplyingId(id);
    setStatus(null);
    setError(null);
    const response = await fetch(`/api/command-center/recommendations/${id}/apply`, {
      method: "POST",
      headers,
    });
    const payload = (await response.json().catch(() => null)) as { ok?: boolean; error?: { message?: string } } | null;
    if (!response.ok) {
      setError(payload?.error?.message ?? "Failed to apply automation recommendation.");
      setApplyingId(null);
      return;
    }
    setStatus("Automation recommendation applied. Flow created in Automation module.");
    setApplyingId(null);
    await loadOverview(headers);
  };

  const downloadReport = async (format: "pdf" | "csv") => {
    if (!headers) {
      return;
    }
    setDownloading(format);
    setError(null);
    const response = await fetch(`/api/command-center/report?format=${format}`, {
      headers,
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(payload?.error?.message ?? `Failed to download ${format.toUpperCase()} report.`);
      setDownloading(null);
      return;
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = format === "pdf" ? "wellstreak-daily-business-report.pdf" : "wellstreak-daily-business-report.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
    setDownloading(null);
  };

  const healthBand = useMemo(() => {
    const score = data?.executiveOverview.highIntentCustomers ?? 0;
    if (score >= 10) {
      return "High Conversion Momentum";
    }
    if (score >= 4) {
      return "Stable Growth Momentum";
    }
    return "Needs Opportunity Expansion";
  }, [data]);

  return (
    <DashboardShell
      title="Business Command Center"
      description="Executive AI layer that detects opportunities, tracks workforce performance, and delivers daily strategy recommendations."
    >
      {loading ? (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <div className="glass-card h-32 animate-pulse" />
          <div className="glass-card h-32 animate-pulse" />
          <div className="glass-card h-32 animate-pulse" />
          <div className="glass-card h-32 animate-pulse" />
          <div className="glass-card h-32 animate-pulse" />
        </section>
      ) : null}

      {!loading && data ? (
        <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <Metric title="Conversations Today" value={data.executiveOverview.conversationsToday} />
            <Metric title="Leads Detected" value={data.executiveOverview.leadsDetected} />
            <Metric title="High Intent Customers" value={data.executiveOverview.highIntentCustomers} />
            <Metric title="Support Issues" value={data.executiveOverview.supportIssues} />
            <Metric title="Avg AI Response" value={`${data.executiveOverview.avgAiResponseTimeSeconds}s`} />
          </section>

          <section className="mt-4 grid gap-4 xl:grid-cols-3">
            <article className="glass-card p-4 sm:p-5 xl:col-span-2">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">AI Strategic Insights</h2>
              <p className="mt-1 text-sm muted">Pattern-derived recommendations from live conversation behavior.</p>
              <div className="mt-3 space-y-2">
                {data.strategicInsights.map((insight) => (
                  <article key={insight.id} className="rounded-xl border border-white/10 bg-[#0c1529] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{insight.title}</p>
                      <span className="rounded-full border border-cyan-300/40 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-100">
                        {(insight.signalStrength * 100).toFixed(0)}% signal
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-white/75">{insight.recommendation}</p>
                  </article>
                ))}
              </div>
            </article>

            <article className="glass-card p-4 sm:p-5">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Customer Behavior Insights</h2>
              <div className="mt-3 space-y-2 text-sm">
                <div className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
                  <p className="text-white/70">Top Channel</p>
                  <p className="font-semibold">{data.trends.topChannel === "none" ? "N/A" : data.trends.topChannel.toUpperCase()}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
                  <p className="text-white/70">Peak Conversation Hours</p>
                  <p className="font-semibold">{data.trends.peakHours}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
                  <p className="text-white/70">Top Product Request Theme</p>
                  <p className="font-semibold">{data.trends.topProductRequested}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
                  <p className="text-white/70">Most Common Support Issue</p>
                  <p className="font-semibold">{data.trends.commonSupportIssue}</p>
                </div>
                <div className="rounded-xl border border-cyan-300/35 bg-cyan-500/10 px-3 py-2 text-cyan-100">
                  <p className="text-xs">Growth Health</p>
                  <p className="font-semibold">{healthBand}</p>
                </div>
              </div>
            </article>
          </section>

          <section className="mt-4 grid gap-4 xl:grid-cols-2">
            <article className="glass-card p-4 sm:p-5">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Revenue Opportunity Detector</h2>
              <p className="mt-1 text-sm muted">High-intent prospects detected from channel conversations.</p>
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full text-left text-xs">
                  <thead className="text-white/65">
                    <tr>
                      <th className="px-2 py-2">Customer</th>
                      <th className="px-2 py-2">Channel</th>
                      <th className="px-2 py-2">Intent Score</th>
                      <th className="px-2 py-2">Recommended Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.hotLeads.length === 0 ? (
                      <tr>
                        <td className="px-2 py-3 text-white/60" colSpan={4}>
                          No hot leads detected yet.
                        </td>
                      </tr>
                    ) : null}
                    {data.hotLeads.map((lead) => (
                      <tr key={lead.id} className="border-t border-white/10">
                        <td className="px-2 py-2 text-white">{lead.customer}</td>
                        <td className="px-2 py-2 uppercase">{lead.channel}</td>
                        <td className="px-2 py-2 text-cyan-200">{lead.intentScore}</td>
                        <td className="px-2 py-2">{lead.recommendedAction}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="glass-card p-4 sm:p-5">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Automation Recommendations</h2>
              <p className="mt-1 text-sm muted">Apply one click to create workflow in Automation module.</p>
              <div className="mt-3 space-y-2">
                {data.automationRecommendations.length === 0 ? <p className="text-sm muted">No recommendations available.</p> : null}
                {data.automationRecommendations.map((item) => (
                  <article key={item.id} className="rounded-xl border border-white/10 bg-[#0c1529] p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{item.title}</p>
                        <p className="mt-1 text-xs text-white/70">{item.description}</p>
                        <p className="mt-1 text-[11px] text-white/50">Created: {formatDate(item.createdAt)}</p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] ${
                          item.status === "pending"
                            ? "bg-amber-500/20 text-amber-200"
                            : item.status === "applied"
                              ? "bg-emerald-500/20 text-emerald-200"
                              : "bg-slate-500/20 text-slate-200"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div className="mt-3">
                      <button
                        type="button"
                        className="btn-brand px-3 py-2 text-xs"
                        disabled={item.status !== "pending" || applyingId === item.id}
                        onClick={() => void applyRecommendation(item.id)}
                      >
                        {applyingId === item.id ? "Applying..." : "Apply Automation"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </article>
          </section>

          <section className="mt-4">
            <article className="glass-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">AI Employee Performance Review</h2>
                  <p className="mt-1 text-sm muted">Role-level strengths, weaknesses, and optimization suggestions.</p>
                </div>
              </div>
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                {data.employeeReviews.map((review) => (
                  <article key={review.agentId} className="rounded-xl border border-white/10 bg-[#0c1529] p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">{review.employeeName}</p>
                        <p className="text-xs text-white/60">{review.role}</p>
                      </div>
                      <p className="rounded-full border border-cyan-300/35 bg-cyan-500/10 px-2 py-0.5 text-xs text-cyan-100">
                        Score {review.performanceScore}
                      </p>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-white/75">
                      <p>Conversations: {review.conversationsHandled}</p>
                      <p>Lead Signals: {review.leadSignalsDetected}</p>
                      <p>Resolution: {review.resolutionRate}%</p>
                      <p>Satisfaction: {review.customerSatisfaction}%</p>
                      <p>Escalations: {review.escalations}</p>
                      <p>Response: {(review.responseTimeMs / 1000).toFixed(1)}s</p>
                    </div>
                    <p className="mt-2 text-xs text-emerald-200"><strong>Strength:</strong> {review.strength}</p>
                    <p className="mt-1 text-xs text-amber-200"><strong>Weakness:</strong> {review.weakness}</p>
                    <p className="mt-1 text-xs text-cyan-100"><strong>Suggestion:</strong> {review.suggestion}</p>
                  </article>
                ))}
              </div>
            </article>
          </section>

          <section className="mt-4">
            <article className="glass-card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Daily AI Business Report</h2>
                  <p className="mt-1 text-sm muted">Strategic summary generated from live workspace operations.</p>
                  <p className="mt-1 text-xs text-white/60">Generated: {formatDate(data.dailyReport.generatedAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-ghost px-3 py-2 text-xs"
                    disabled={downloading !== null}
                    onClick={() => void downloadReport("csv")}
                  >
                    {downloading === "csv" ? "Downloading CSV..." : "Download CSV"}
                  </button>
                  <button
                    type="button"
                    className="btn-brand px-3 py-2 text-xs"
                    disabled={downloading !== null}
                    onClick={() => void downloadReport("pdf")}
                  >
                    {downloading === "pdf" ? "Downloading PDF..." : "Download PDF"}
                  </button>
                </div>
              </div>
              <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-white/10 bg-[#0c1529] p-4 text-xs text-white/80">
                {data.dailyReport.text}
              </pre>
            </article>
          </section>
        </>
      ) : null}

      {error ? <p className="mt-4 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
      {status ? <p className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{status}</p> : null}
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

