"use client";

import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { supabase } from "@/lib/supabase";
import { loadClientCompanyContext, type ClientCompanyContext } from "@/lib/client-context";

type Summary = {
  activeEmployees: number;
  conversationCount: number;
  avgResponseTimeMs: number;
  planStatus: string;
  trialEndsAt: string | null;
};

type EmployeeRow = {
  id: string;
  role: "sales" | "support" | "hr";
  tone: string;
  is_active: boolean;
};

type IntegrationRow = {
  id: string;
  platform: string;
  is_active: boolean;
};

type ConversationRow = {
  id: string;
  platform: string;
  sender: "user" | "ai";
  customer_identifier: string;
  message: string;
  created_at: string;
};

export default function DashboardPage() {
  const [context, setContext] = useState<ClientCompanyContext | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationRow[]>([]);
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const headers = useMemo(() => {
    if (!context?.companyId) {
      return null;
    }
    return {
      "x-company-id": context.companyId,
      "x-user-id": context.userId,
    };
  }, [context]);

  useEffect(() => {
    const bootstrap = async () => {
      setLoading(true);
      const ctx = await loadClientCompanyContext();
      setContext(ctx);
      setLoading(false);
      if (!ctx?.companyId) {
        setError("No company context found. Complete signup or map your user to a company.");
      }
    };

    void bootstrap();
  }, []);

  useEffect(() => {
    if (!headers) {
      return;
    }

    let active = true;

    const fetchAll = async () => {
      const [summaryRes, employeeRes, integrationRes, conversationRes] = await Promise.all([
        fetch("/api/analytics/summary", { headers }),
        fetch("/api/employees/list", { headers }),
        fetch("/api/integrations/list", { headers }),
        fetch("/api/analytics/conversations?limit=12", { headers }),
      ]);

      if (!summaryRes.ok || !employeeRes.ok || !integrationRes.ok || !conversationRes.ok) {
        setError("Failed to load dashboard data.");
        return;
      }

      const summaryData = (await summaryRes.json()) as { data: Summary };
      const employeeData = (await employeeRes.json()) as { data: EmployeeRow[] };
      const integrationData = (await integrationRes.json()) as { data: IntegrationRow[] };
      const conversationData = (await conversationRes.json()) as { data: ConversationRow[] };

      if (!active) {
        return;
      }

      setSummary(summaryData.data);
      setEmployees(employeeData.data);
      setIntegrations(integrationData.data);
      setConversations(conversationData.data);
      setError(null);
    };

    void fetchAll();

    const channel = supabase
      .channel(`dashboard-${headers["x-company-id"]}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversations", filter: `company_id=eq.${headers["x-company-id"]}` },
        () => {
          void fetchAll();
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "employees", filter: `company_id=eq.${headers["x-company-id"]}` },
        () => {
          void fetchAll();
        },
      )
      .subscribe();

    const interval = setInterval(() => {
      void fetchAll();
    }, 25000);

    return () => {
      active = false;
      clearInterval(interval);
      void supabase.removeChannel(channel);
    };
  }, [headers]);

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="grid gap-4 lg:grid-cols-3">
          <article className="glass-card p-5 sm:p-6 lg:col-span-2">
            <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">COMMAND CENTER</p>
            <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Realtime AI Workforce Dashboard</h1>
            <p className="mt-3 muted">
              Monitor employee activity, conversation throughput, response speed, plan status, integrations, and referral performance.
            </p>
            {context?.fullName ? <p className="mt-3 text-sm muted">Signed in as {context.fullName}</p> : null}
          </article>
          <article className="glass-card p-5 sm:p-6">
            <p className="text-xs font-semibold tracking-[0.15em] text-cyan-300">STATUS</p>
            <p className="mt-2 text-sm muted">{loading ? "Loading..." : "Live"}</p>
            <p className="mt-2 text-sm muted">Plan: {summary?.planStatus ?? "trial"}</p>
            <p className="text-sm muted">Trial ends: {summary?.trialEndsAt ? new Date(summary.trialEndsAt).toLocaleDateString() : "N/A"}</p>
          </article>
        </section>

        <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric title="Active AI Employees" value={summary?.activeEmployees ?? 0} />
          <Metric title="Conversations" value={summary?.conversationCount ?? 0} />
          <Metric title="Avg Response" value={`${summary?.avgResponseTimeMs ?? 0}ms`} />
          <Metric title="Integrations" value={integrations.filter((item) => item.is_active).length} />
        </section>

        {error ? <p className="mt-6 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}

        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          <article className="glass-card p-4 sm:p-5 lg:col-span-2">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Live Conversations</h2>
            <div className="mt-4 max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {conversations.length === 0 ? <p className="text-sm muted">No conversations yet.</p> : null}
              {conversations.map((conversation) => (
                <div key={conversation.id} className="glass-card-soft rounded-xl p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs muted">
                    <span>{conversation.platform}</span>
                    <span>{new Date(conversation.created_at).toLocaleTimeString()}</span>
                  </div>
                  <p className="mt-1 text-xs muted">{conversation.customer_identifier}</p>
                  <p className="mt-2 break-words text-sm">{conversation.message}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="glass-card p-4 sm:p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">AI Employees</h2>
            <div className="mt-4 space-y-2">
              {employees.length === 0 ? <p className="text-sm muted">No employees configured.</p> : null}
              {employees.map((employee) => (
                <div key={employee.id} className="glass-card-soft rounded-xl p-3">
                  <p className="text-sm font-semibold uppercase">{employee.role} AI</p>
                  <p className="text-xs muted">Tone: {employee.tone}</p>
                  <p className={`text-xs ${employee.is_active ? "text-emerald-300" : "text-rose-300"}`}>
                    {employee.is_active ? "Active" : "Paused"}
                  </p>
                </div>
              ))}
            </div>
          </article>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="glass-card p-4 sm:p-5">
            <h3 className="font-[var(--font-space-grotesk)] text-xl font-bold">Platform Integrations</h3>
            <div className="mt-3 space-y-2">
              {integrations.length === 0 ? <p className="text-sm muted">No integrations connected.</p> : null}
              {integrations.map((integration) => (
                <div key={integration.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2a3c65] px-3 py-2 text-sm">
                  <span className="uppercase">{integration.platform}</span>
                  <span className={integration.is_active ? "text-emerald-300" : "text-rose-300"}>
                    {integration.is_active ? "Connected" : "Disabled"}
                  </span>
                </div>
              ))}
            </div>
          </article>

          <article className="glass-card p-4 sm:p-5">
            <h3 className="font-[var(--font-space-grotesk)] text-xl font-bold">Quick Actions</h3>
            <div className="mt-3 grid gap-2 text-sm">
              <a href="/chat" className="btn-ghost break-words px-3 py-2 text-left">Open AI Chat Engine</a>
              <a href="/pricing" className="btn-ghost break-words px-3 py-2 text-left">Manage Billing and Plans</a>
              <a href="/support" className="btn-ghost break-words px-3 py-2 text-left">Access Help Center</a>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}

function Metric({ title, value }: { title: string; value: string | number }) {
  return (
    <article className="glass-card p-5">
      <p className="text-sm muted">{title}</p>
      <p className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">{value}</p>
    </article>
  );
}
