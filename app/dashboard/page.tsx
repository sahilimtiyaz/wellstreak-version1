"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";
import { supabase } from "@/lib/supabase";

type EnterpriseAnalytics = {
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

type AgentListItem = {
  id: string;
  displayName: string;
  roleLabel: string;
  status: string;
  channels: Array<{ platform: string; isActive: boolean }>;
};

export default function DashboardHomePage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [analytics, setAnalytics] = useState<EnterpriseAnalytics | null>(null);
  const [agents, setAgents] = useState<AgentListItem[]>([]);
  const [loading, setLoading] = useState(true);

  const topChannels = useMemo(() => {
    if (!analytics) {
      return [];
    }
    return [...analytics.channelPerformance].sort((a, b) => b.count - a.count).slice(0, 4);
  }, [analytics]);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      const ctx = await loadClientCompanyContext();
      if (!active || !ctx?.companyId) {
        return;
      }
      const nextHeaders = buildClientScopeHeaders(ctx);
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
    const fetchAll = async () => {
      setLoading(true);
      const [analyticsRes, agentsRes] = await Promise.all([
        fetch("/api/analytics/enterprise", { headers }),
        fetch("/api/agents/list", { headers }),
      ]);

      if (!analyticsRes.ok || !agentsRes.ok) {
        setLoading(false);
        return;
      }

      const analyticsPayload = (await analyticsRes.json()) as { data: EnterpriseAnalytics };
      const agentsPayload = (await agentsRes.json()) as { data: AgentListItem[] };

      if (!active) {
        return;
      }

      setAnalytics(analyticsPayload.data);
      setAgents(agentsPayload.data);
      setLoading(false);
    };

    void fetchAll();

    const channel = supabase
      .channel(`dashboard-enterprise-${headers["x-company-id"]}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversations", filter: `company_id=eq.${headers["x-company-id"]}` },
        () => {
          void fetchAll();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "ai_agents", filter: `company_id=eq.${headers["x-company-id"]}` },
        () => {
          void fetchAll();
        },
      )
      .subscribe();

    const interval = setInterval(() => {
      void fetchAll();
    }, 20_000);

    return () => {
      active = false;
      clearInterval(interval);
      void supabase.removeChannel(channel);
    };
  }, [headers]);

  return (
    <DashboardShell
      title="Dashboard Overview"
      description="Your AI operations system is live across lead flow, conversations, channels, and workspace health."
      actions={
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/agents/new" className="btn-brand px-3 py-2 text-xs font-semibold">
            Add & Activate Employee
          </Link>
          <Link href="/dashboard/integrations" className="btn-ghost px-3 py-2 text-xs font-semibold">
            Add & Activate Integration
          </Link>
          <Link href="/dashboard/referrals" className="btn-ghost px-3 py-2 text-xs font-semibold">
            Referral Program
          </Link>
        </div>
      }
    >
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <StatCard title="Active AI Employees" value={analytics?.activeAgents ?? 0} loading={loading} />
        <StatCard title="Leads Today" value={analytics?.leadsToday ?? 0} loading={loading} />
        <StatCard title="Conversations Today" value={analytics?.conversationsToday ?? 0} loading={loading} />
        <StatCard title="Conversion Rate" value={`${analytics?.conversionRate ?? 0}%`} loading={loading} />
        <StatCard title="Avg Response" value={`${analytics?.avgResponseTimeMs ?? 0} ms`} loading={loading} />
        <StatCard title="AI Cost Today (USD)" value={analytics?.aiCostToday?.toFixed(4) ?? "0.0000"} loading={loading} />
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-3">
        <article className="glass-card p-4 sm:p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Channel Performance</h2>
            <Link href="/dashboard/analytics" className="text-xs text-cyan-200">
              Open Full Performance Insights
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {(topChannels.length === 0 ? [{ platform: "webchat", count: 0 }] : topChannels).map((item) => {
              const max = Math.max(...(topChannels.length > 0 ? topChannels.map((entry) => entry.count) : [1]));
              const width = max > 0 ? Math.max((item.count / max) * 100, 4) : 4;
              return (
                <div key={item.platform}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="uppercase text-white/80">{item.platform}</span>
                    <span className="text-cyan-200">{item.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10">
                    <div
                      className="h-2 rounded-full bg-gradient-to-r from-[#1EA7FF] to-[#4FD1FF]"
                      style={{ width: `${width}%`, transition: "width 0.6s ease" }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        <article className="glass-card p-4 sm:p-5">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Quick Actions</h2>
          <div className="mt-3 grid gap-2">
            <Link href="/dashboard/agents/new" className="btn-ghost px-3 py-2 text-left text-sm">
              Add & Activate Employee
            </Link>
            <Link href="/dashboard/integrations" className="btn-ghost px-3 py-2 text-left text-sm">
              Add & Activate Integration
            </Link>
            <Link href="/dashboard/reports" className="btn-ghost px-3 py-2 text-left text-sm">
              Open Business Reports
            </Link>
            <Link href="/dashboard/referrals" className="btn-ghost px-3 py-2 text-left text-sm">
              Referral Dashboard
            </Link>
            <Link href="/dashboard/settings" className="btn-ghost px-3 py-2 text-left text-sm">
              Security Settings
            </Link>
          </div>
          <p className="mt-3 text-xs text-cyan-200">Revenue tracked: INR {analytics?.totalRevenue?.toFixed(2) ?? "0.00"}</p>
        </article>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="glass-card p-4 sm:p-5">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Messages by Agent</h2>
          <div className="mt-3 space-y-2">
            {(analytics?.messagesPerAgent ?? []).length === 0 ? (
              <>
                <p className="text-sm muted">Your AI workforce is ready. Start your first interaction to activate your system.</p>
                <p className="mt-2 text-xs muted">Test your AI employee or connect a channel to begin.</p>
              </>
            ) : (
              analytics?.messagesPerAgent.slice(0, 6).map((item) => (
                <div key={item.agent} className="glass-card-soft flex items-center justify-between rounded-xl px-3 py-2 text-sm">
                  <span className="truncate">{item.agent}</span>
                  <span className="text-cyan-200">{item.count}</span>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="glass-card p-4 sm:p-5">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Recently Hired AI Employees</h2>
          <div className="mt-3 space-y-2">
            {agents.length === 0 ? <p className="text-sm muted">Create your first AI staff member to start handling conversations.</p> : null}
            {agents.slice(0, 6).map((agent) => (
              <Link
                key={agent.id}
                href={`/dashboard/agents/${agent.id}/train`}
                className="glass-card-soft block rounded-xl px-3 py-3 transition hover:border-cyan-300/45"
              >
                <p className="text-sm font-semibold">{agent.displayName}</p>
                <p className="text-xs muted">{agent.roleLabel}</p>
                <p className="mt-1 text-xs text-cyan-200">
                  {agent.channels.filter((channel) => channel.isActive).map((channel) => channel.platform).join(", ") || "No channels"}
                </p>
              </Link>
            ))}
          </div>
        </article>
      </section>
    </DashboardShell>
  );
}

function StatCard(props: { title: string; value: string | number; loading: boolean }) {
  return (
    <article className="glass-card p-4 sm:p-5">
      <p className="text-xs tracking-[0.12em] text-white/60">{props.title}</p>
      {props.loading ? (
        <div className="mt-3 h-8 w-24 animate-pulse rounded-lg bg-white/10" />
      ) : (
        <p className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold animate-rise">
          {props.value}
        </p>
      )}
    </article>
  );
}


