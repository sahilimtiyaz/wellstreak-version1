"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";

type AnalyticsPayload = {
  activeAgents: number;
  leadsToday: number;
  conversationsToday: number;
  conversionRate: number;
  avgResponseTimeMs: number;
  aiCostToday: number;
  channelPerformance: Array<{ platform: string; count: number }>;
  messagesPerAgent: Array<{ agent: string; count: number }>;
  totalRevenue: number;
};

export default function AnalyticsPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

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

  useEffect(() => {
    if (!headers) {
      return;
    }

    let active = true;
    const fetchAnalytics = async () => {
      setLoading(true);
      const response = await fetch("/api/analytics/enterprise", { headers });
      if (!response.ok) {
        setLoading(false);
        return;
      }
      const payload = (await response.json()) as { data: AnalyticsPayload };
      if (!active) {
        return;
      }
      setAnalytics(payload.data);
      setLoading(false);
    };

    void fetchAnalytics();
    const interval = setInterval(() => {
      void fetchAnalytics();
    }, 20_000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [headers]);

  const maxChannelCount = useMemo(() => {
    return Math.max(1, ...(analytics?.channelPerformance ?? []).map((item) => item.count));
  }, [analytics]);

  const maxAgentCount = useMemo(() => {
    return Math.max(1, ...(analytics?.messagesPerAgent ?? []).map((item) => item.count));
  }, [analytics]);

  return (
    <DashboardShell
      title="Performance Insights"
      description="Monitor channel performance, conversion momentum, response speed, and AI employee throughput."
    >
      {loading ? (
        <section className="grid gap-4 lg:grid-cols-2">
          <div className="glass-card h-72 animate-pulse" />
          <div className="glass-card h-72 animate-pulse" />
        </section>
      ) : null}

      {!loading ? (
        <>
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <Metric title="Leads Today" value={analytics?.leadsToday ?? 0} />
            <Metric title="Conversations" value={analytics?.conversationsToday ?? 0} />
            <Metric title="Conversion Rate" value={`${analytics?.conversionRate ?? 0}%`} />
            <Metric title="Avg Response" value={`${analytics?.avgResponseTimeMs ?? 0}ms`} />
            <Metric title="AI Cost Today (USD)" value={`${analytics?.aiCostToday?.toFixed(4) ?? "0.0000"}`} />
          </section>

          <section className="mt-4 grid gap-4 lg:grid-cols-2">
            <article className="glass-card p-4 sm:p-6">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Channel Performance</h2>
              <div className="mt-4 space-y-3">
                {(analytics?.channelPerformance ?? []).map((channel) => (
                  <div key={channel.platform}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="uppercase text-white/80">{channel.platform}</span>
                      <span className="text-cyan-200">{channel.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10">
                      <div
                        className="h-2 rounded-full bg-gradient-to-r from-[#1EA7FF] to-[#4FD1FF]"
                        style={{
                          width: `${Math.max((channel.count / maxChannelCount) * 100, 6)}%`,
                          transition: "width 0.45s ease",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>

            <article className="glass-card p-4 sm:p-6">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Messages per Agent</h2>
              <div className="mt-4 space-y-3">
                {(analytics?.messagesPerAgent ?? []).slice(0, 10).map((item) => (
                  <div key={item.agent}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="truncate text-white/80">{item.agent}</span>
                      <span className="text-cyan-200">{item.count}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10">
                      <div
                        className="h-2 rounded-full bg-gradient-to-r from-[#0B3C5D] to-[#1EA7FF]"
                        style={{
                          width: `${Math.max((item.count / maxAgentCount) * 100, 6)}%`,
                          transition: "width 0.45s ease",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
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
      <p className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold">{props.value}</p>
    </article>
  );
}


