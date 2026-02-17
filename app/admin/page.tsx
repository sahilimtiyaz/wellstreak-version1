"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { loadClientCompanyContext } from "@/lib/client-context";

type AdminOverview = {
  totals: {
    companies: number;
    users: number;
    activeSubscriptions: number;
    revenue: number;
    apiCalls: number;
    totalAiCostUsd: number;
  };
  companies: Array<{
    id: string;
    company_name?: string;
    name?: string;
    is_banned?: boolean;
    created_at: string;
  }>;
  logs: Array<{
    id: string;
    action: string;
    resource: string;
    company_id: string | null;
    created_at: string;
  }>;
  aiUsage: Array<{
    provider: string;
    status: string;
    estimated_cost_usd: number;
    created_at: string;
  }>;
};

export default function AdminPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const context = await loadClientCompanyContext();
      if (!active || !context?.userId) {
        setLoading(false);
        return;
      }
      const nextHeaders = {
        "x-user-id": context.userId,
        "x-company-id": context.companyId ?? "",
      };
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
    const load = async () => {
      setLoading(true);
      const response = await fetch("/api/admin/overview", { headers });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
        if (!active) {
          return;
        }
        setError(payload.error?.message ?? "Failed to load admin panel.");
        setLoading(false);
        return;
      }
      const payload = (await response.json()) as { data: AdminOverview };
      if (!active) {
        return;
      }
      setOverview(payload.data);
      setError(null);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [headers]);

  const companies = useMemo(() => overview?.companies ?? [], [overview]);

  const toggleBan = async (companyId: string, isBanned: boolean) => {
    if (!headers) {
      return;
    }

    const response = await fetch("/api/admin/company/ban", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        companyId,
        isBanned: !isBanned,
      }),
    });

    if (!response.ok) {
      setError("Failed to update company status.");
      return;
    }

    setOverview((prev) =>
      prev
        ? {
            ...prev,
            companies: prev.companies.map((company) =>
              company.id === companyId ? { ...company, is_banned: !isBanned } : company,
            ),
          }
        : prev,
    );
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-6">
          <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">SUPER ADMIN</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold">Platform Administration</h1>
          <p className="mt-2 muted">Review global companies, revenue, active users, and audit logs with role-protected controls.</p>
        </section>

        {loading ? (
          <section className="mt-4 grid gap-4 md:grid-cols-4">
            <div className="glass-card h-28 animate-pulse" />
            <div className="glass-card h-28 animate-pulse" />
            <div className="glass-card h-28 animate-pulse" />
            <div className="glass-card h-28 animate-pulse" />
          </section>
        ) : null}

        {overview ? (
          <>
            <section className="mt-4 grid gap-4 md:grid-cols-3 xl:grid-cols-6">
              <Metric title="Companies" value={overview.totals.companies} />
              <Metric title="Users" value={overview.totals.users} />
              <Metric title="Active Subscriptions" value={overview.totals.activeSubscriptions} />
              <Metric title="Revenue (INR)" value={overview.totals.revenue.toFixed(2)} />
              <Metric title="AI API Calls" value={overview.totals.apiCalls} />
              <Metric title="AI Cost (USD)" value={overview.totals.totalAiCostUsd.toFixed(4)} />
            </section>

            <section className="mt-4 grid gap-4 lg:grid-cols-2">
              <article className="glass-card p-4 sm:p-6">
                <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Companies</h2>
                <div className="mt-3 space-y-2">
                  {companies.map((company) => (
                    <div key={company.id} className="glass-card-soft flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm">
                      <div>
                        <p className="font-semibold">{company.company_name ?? company.name ?? company.id}</p>
                        <p className="text-xs muted">{new Date(company.created_at).toLocaleDateString()}</p>
                      </div>
                      <button
                        type="button"
                        className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                          company.is_banned ? "bg-emerald-500/20 text-emerald-200" : "bg-red-500/20 text-red-200"
                        }`}
                        onClick={() => void toggleBan(company.id, Boolean(company.is_banned))}
                      >
                        {company.is_banned ? "Unban" : "Ban"}
                      </button>
                    </div>
                  ))}
                </div>
              </article>

              <article className="glass-card p-4 sm:p-6">
                <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Audit Logs</h2>
                <div className="mt-3 max-h-[480px] space-y-2 overflow-y-auto pr-1">
                  {(overview.logs ?? []).map((log) => (
                    <div key={log.id} className="glass-card-soft rounded-xl px-3 py-2 text-xs">
                      <p className="font-semibold">{log.action} | {log.resource}</p>
                      <p className="muted">
                        {log.company_id ?? "platform"} | {new Date(log.created_at).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            </section>

            <section className="mt-4 glass-card p-4 sm:p-6">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">AI Usage Feed</h2>
              <div className="mt-3 max-h-[360px] space-y-2 overflow-y-auto pr-1">
                {(overview.aiUsage ?? []).slice(0, 200).map((item, index) => (
                  <div key={`${item.created_at}-${index}`} className="glass-card-soft rounded-xl px-3 py-2 text-xs">
                    <p className="font-semibold">
                      {item.provider.toUpperCase()} | {item.status}
                    </p>
                    <p className="muted">
                      USD {Number(item.estimated_cost_usd ?? 0).toFixed(6)} |{" "}
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : null}

        {error ? <p className="mt-4 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
      </main>
    </div>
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


