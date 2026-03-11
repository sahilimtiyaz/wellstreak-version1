"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/app/components/site-header";
import { FOUNDER_EMAIL, isFounderEmail } from "@/lib/founder";
import { supabase } from "@/lib/supabase";

type FounderOverview = {
  overview: {
    totalUsers: number;
    totalCompanies: number;
    activeCompaniesToday: number;
    activeAiEmployees: number;
    totalConversationsToday: number;
    newSignupsToday: number;
  };
  revenue: {
    mrrInr: number;
    activeSubscriptions: number;
    trialUsers: number;
    cancelledSubscriptions: number;
    upcomingTrialExpirations: number;
  };
  apiUsage: {
    requestsToday: {
      groq: number;
      gemini: number;
      anthropic: number;
      openai: number;
      other: number;
    };
    estimatedCostUsdToday: number;
    estimatedCostUsdTotal: number;
    failedToday: number;
  };
  userAnalytics: {
    dau: number;
    wau: number;
    mau: number;
    averageSessionDurationMinutes: number;
    mostUsedPlatformFeature: string;
  };
  performance: {
    newUsersToday: number;
    trialToPaidConversionRate: number;
    customerChurnRate: number;
    userRetentionPercentage: number;
  };
  alerts: Array<{
    id: string;
    level: "critical" | "warning" | "info";
    source: string;
    title: string;
    detail: string;
    createdAt: string;
  }>;
  activityFeed: Array<{
    id: string;
    type: "user_signup" | "company_created" | "employee_hired" | "conversation_started";
    label: string;
    companyName: string | null;
    createdAt: string;
  }>;
  liveConversations: Array<{
    id: string;
    companyName: string;
    employeeRole: "sales" | "support" | "hr" | "custom";
    employeeLabel: string;
    customerLabel: string;
    customerMessage: string;
    aiResponse: string;
    channel: string;
    timestamp: string;
  }>;
  companies: Array<{
    id: string;
    companyName: string;
    signupDate: string;
    aiEmployeesHired: number;
    channelsConnected: number;
    conversationsToday: number;
    subscriptionPlan: string;
    activityScore: number;
  }>;
};

type RoleFilter = "all" | "sales" | "support" | "hr" | "custom";
type CompanySort = "activity" | "signup";

function formatDate(value: string | null | undefined) {
  if (!value) {
    return "N/A";
  }
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

function formatCurrencyInr(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCurrencyUsd(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

function MetricCard(props: { title: string; value: string | number; meta?: string }) {
  return (
    <article className="glass-card p-4 sm:p-5">
      <p className="text-xs uppercase tracking-[0.14em] text-white/55">{props.title}</p>
      <p className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">{props.value}</p>
      {props.meta ? <p className="mt-2 text-xs text-white/65">{props.meta}</p> : null}
    </article>
  );
}

function getAlertClass(level: FounderOverview["alerts"][number]["level"]) {
  if (level === "critical") {
    return "border-red-400/40 bg-red-500/10 text-red-100";
  }
  if (level === "warning") {
    return "border-amber-400/40 bg-amber-500/10 text-amber-100";
  }
  return "border-cyan-400/35 bg-cyan-500/10 text-cyan-100";
}

function ProviderRow(props: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
      <span className="text-white/72">{props.label}</span>
      <span className="font-semibold">{props.value}</span>
    </div>
  );
}

export default function FounderPage() {
  const router = useRouter();
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authorized, setAuthorized] = useState(false);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<FounderOverview | null>(null);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [companySort, setCompanySort] = useState<CompanySort>("activity");

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const [{ data: sessionData }, { data: userData }] = await Promise.all([
        supabase.auth.getSession(),
        supabase.auth.getUser(),
      ]);

      if (!active) {
        return;
      }

      const user = userData.user ?? sessionData.session?.user ?? null;
      const token = sessionData.session?.access_token ?? null;
      if (!user || !isFounderEmail(user.email) || !token) {
        router.replace("/");
        return;
      }

      setAuthorized(true);
      setAccessToken(token);
      setLoadingAuth(false);
    };

    void bootstrap();

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) {
        return;
      }
      const user = session?.user ?? null;
      if (!user || !isFounderEmail(user.email)) {
        router.replace("/");
        return;
      }
      setAuthorized(true);
      setAccessToken(session?.access_token ?? null);
      setLoadingAuth(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  useEffect(() => {
    if (!authorized || !accessToken) {
      return;
    }

    const registerPwaShell = async () => {
      if (!("serviceWorker" in navigator)) {
        return;
      }
      try {
        await navigator.serviceWorker.register("/founder-sw.js", {
          scope: "/founder",
        });
      } catch {
        // non-blocking
      }
    };

    void registerPwaShell();
  }, [accessToken, authorized]);

  useEffect(() => {
    if (!authorized || !accessToken) {
      return;
    }

    let active = true;
    const load = async () => {
      setLoading(true);
      const response = await fetch("/api/founder/overview", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as
        | { data?: FounderOverview; error?: { message?: string } }
        | null;

      if (!active) {
        return;
      }

      if (!response.ok) {
        setError(payload?.error?.message ?? "Failed to load founder command center.");
        setLoading(false);
        return;
      }

      setData(payload?.data ?? null);
      setError(null);
      setLoading(false);
    };

    void load();
    const interval = window.setInterval(() => {
      void load();
    }, 20_000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [accessToken, authorized]);

  const filteredConversations = useMemo(() => {
    const rows = data?.liveConversations ?? [];
    if (roleFilter === "all") {
      return rows;
    }
    return rows.filter((item) => item.employeeRole === roleFilter);
  }, [data?.liveConversations, roleFilter]);

  const sortedCompanies = useMemo(() => {
    const rows = [...(data?.companies ?? [])];
    if (companySort === "signup") {
      return rows.sort((a, b) => new Date(b.signupDate).getTime() - new Date(a.signupDate).getTime());
    }
    return rows.sort((a, b) => b.activityScore - a.activityScore);
  }, [companySort, data?.companies]);

  if (loadingAuth) {
    return (
      <div className="min-h-screen grid-overlay">
        <SiteHeader />
        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
          <section className="glass-card p-6">
            <p className="text-sm text-white/70">Checking founder access...</p>
          </section>
        </main>
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-cyan-200">FOUNDER COMMAND CENTER</p>
              <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">WellStreak AI Platform Control</h1>
              <p className="mt-2 max-w-3xl text-sm text-white/72 sm:text-base">
                Founder-only monitoring for platform growth, customer operations, AI activity, API cost, and technical health.
              </p>
            </div>
            <div className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-200">
              Access locked to {FOUNDER_EMAIL}
            </div>
          </div>
        </section>

        {loading ? (
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={`founder-skeleton-${index}`} className="glass-card h-28 animate-pulse" />
            ))}
          </section>
        ) : null}

        {!loading && data ? (
          <>
            <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
              <MetricCard title="Total Users" value={data.overview.totalUsers} />
              <MetricCard title="Total Companies" value={data.overview.totalCompanies} />
              <MetricCard title="Active Companies Today" value={data.overview.activeCompaniesToday} />
              <MetricCard title="Active AI Employees" value={data.overview.activeAiEmployees} />
              <MetricCard title="Conversations Today" value={data.overview.totalConversationsToday} />
              <MetricCard title="New Signups Today" value={data.overview.newSignupsToday} />
            </section>

            <section className="grid gap-4 xl:grid-cols-3">
              <article className="glass-card p-4 sm:p-5">
                <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Revenue Dashboard</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                  <MetricCard title="MRR" value={formatCurrencyInr(data.revenue.mrrInr)} />
                  <MetricCard title="Active Subscriptions" value={data.revenue.activeSubscriptions} />
                  <MetricCard title="Trial Users" value={data.revenue.trialUsers} />
                  <MetricCard title="Cancelled" value={data.revenue.cancelledSubscriptions} />
                  <MetricCard title="Trials Expiring Soon" value={data.revenue.upcomingTrialExpirations} />
                </div>
              </article>

              <article className="glass-card p-4 sm:p-5">
                <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">AI API Usage</h2>
                <div className="mt-3 space-y-2 text-sm">
                  <ProviderRow label="Groq" value={data.apiUsage.requestsToday.groq} />
                  <ProviderRow label="Gemini" value={data.apiUsage.requestsToday.gemini} />
                  <ProviderRow label="Claude" value={data.apiUsage.requestsToday.anthropic} />
                  <ProviderRow label="OpenAI" value={data.apiUsage.requestsToday.openai} />
                  {data.apiUsage.requestsToday.other > 0 ? <ProviderRow label="Other" value={data.apiUsage.requestsToday.other} /> : null}
                  <div className="mt-3 rounded-xl border border-white/10 bg-[#0c1529] p-3">
                    <p className="text-xs text-white/60">Estimated API cost today</p>
                    <p className="mt-1 text-lg font-semibold">{formatCurrencyUsd(data.apiUsage.estimatedCostUsdToday)}</p>
                    <p className="mt-1 text-xs text-white/50">
                      Total tracked cost: {formatCurrencyUsd(data.apiUsage.estimatedCostUsdTotal)}
                    </p>
                    <p className="mt-1 text-xs text-amber-200">Failed requests today: {data.apiUsage.failedToday}</p>
                  </div>
                </div>
              </article>

              <article className="glass-card p-4 sm:p-5">
                <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">User Analytics</h2>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                  <MetricCard title="DAU" value={data.userAnalytics.dau} />
                  <MetricCard title="WAU" value={data.userAnalytics.wau} />
                  <MetricCard title="MAU" value={data.userAnalytics.mau} />
                  <MetricCard
                    title="Avg Session"
                    value={`${data.userAnalytics.averageSessionDurationMinutes} min`}
                  />
                  <article className="glass-card p-4 sm:p-5">
                    <p className="text-xs uppercase tracking-[0.14em] text-white/55">Most Used Feature</p>
                    <p className="mt-2 text-sm font-semibold">{data.userAnalytics.mostUsedPlatformFeature}</p>
                  </article>
                </div>
              </article>
            </section>

            <section className="grid gap-4 xl:grid-cols-4">
              <MetricCard title="New Users Today" value={data.performance.newUsersToday} />
              <MetricCard title="Trial to Paid" value={formatPercent(data.performance.trialToPaidConversionRate)} />
              <MetricCard title="Customer Churn" value={formatPercent(data.performance.customerChurnRate)} />
              <MetricCard title="User Retention" value={formatPercent(data.performance.userRetentionPercentage)} />
            </section>

            <section className="grid gap-4 xl:grid-cols-3">
              <article className="glass-card p-4 sm:p-5 xl:col-span-1">
                <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">System Health Alerts</h2>
                <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto pr-1">
                  {data.alerts.length === 0 ? (
                    <p className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-3 text-sm text-white/65">
                      No current alerts.
                    </p>
                  ) : null}
                  {data.alerts.map((alert) => (
                    <article key={alert.id} className={`rounded-xl border px-3 py-3 ${getAlertClass(alert.level)}`}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em]">{alert.source}</p>
                        <span className="text-[11px]">{formatDate(alert.createdAt)}</span>
                      </div>
                      <p className="mt-2 text-sm font-semibold">{alert.title}</p>
                      <p className="mt-1 text-xs opacity-90">{alert.detail}</p>
                    </article>
                  ))}
                </div>
              </article>

              <article className="glass-card p-4 sm:p-5 xl:col-span-2">
                <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Live Platform Activity</h2>
                <div className="mt-3 max-h-[420px] space-y-2 overflow-y-auto pr-1">
                  {data.activityFeed.map((item) => (
                    <article key={item.id} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold">{item.label}</p>
                        <span className="text-xs text-white/55">{formatDate(item.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-xs text-white/65">
                        {item.companyName ?? "Platform-wide"} | {item.type.replace(/_/g, " ")}
                      </p>
                    </article>
                  ))}
                </div>
              </article>
            </section>

            <section className="glass-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Live Conversation Monitor</h2>
                  <p className="mt-1 text-sm text-white/68">
                    Cross-company AI conversations with role filters for sales, support, HR, and custom employees.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(["all", "sales", "support", "hr", "custom"] as RoleFilter[]).map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        roleFilter === item
                          ? "border-cyan-300/70 bg-cyan-500/15 text-cyan-100"
                          : "border-white/15 bg-white/5 text-white/70"
                      }`}
                      onClick={() => setRoleFilter(item)}
                    >
                      {item === "all" ? "All Roles" : `${item.toUpperCase()} AI`}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full text-left text-xs">
                  <thead className="text-white/60">
                    <tr>
                      <th className="px-2 py-2">Company</th>
                      <th className="px-2 py-2">Role</th>
                      <th className="px-2 py-2">Customer</th>
                      <th className="px-2 py-2">Customer Message</th>
                      <th className="px-2 py-2">AI Response</th>
                      <th className="px-2 py-2">Time</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredConversations.length === 0 ? (
                      <tr>
                        <td className="px-2 py-3 text-white/60" colSpan={6}>
                          No matching live conversations.
                        </td>
                      </tr>
                    ) : null}
                    {filteredConversations.map((item) => (
                      <tr key={item.id} className="border-t border-white/10 align-top">
                        <td className="px-2 py-3">
                          <p className="font-semibold">{item.companyName}</p>
                          <p className="mt-1 text-[11px] uppercase text-white/55">{item.channel}</p>
                        </td>
                        <td className="px-2 py-3">
                          <p className="font-semibold">{item.employeeLabel}</p>
                        </td>
                        <td className="px-2 py-3">{item.customerLabel}</td>
                        <td className="max-w-[260px] px-2 py-3 text-white/78">{item.customerMessage}</td>
                        <td className="max-w-[260px] px-2 py-3 text-cyan-100">{item.aiResponse}</td>
                        <td className="px-2 py-3 text-white/55">{formatDate(item.timestamp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="glass-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Company Activity Panel</h2>
                  <p className="mt-1 text-sm text-white/68">
                    Workspace-level activity, hiring, channel adoption, conversation volume, and plan visibility.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                      companySort === "activity"
                        ? "border-cyan-300/70 bg-cyan-500/15 text-cyan-100"
                        : "border-white/15 bg-white/5 text-white/70"
                    }`}
                    onClick={() => setCompanySort("activity")}
                  >
                    Sort by Activity
                  </button>
                  <button
                    type="button"
                    className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                      companySort === "signup"
                        ? "border-cyan-300/70 bg-cyan-500/15 text-cyan-100"
                        : "border-white/15 bg-white/5 text-white/70"
                    }`}
                    onClick={() => setCompanySort("signup")}
                  >
                    Sort by Signup Date
                  </button>
                </div>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full text-left text-xs">
                  <thead className="text-white/60">
                    <tr>
                      <th className="px-2 py-2">Company</th>
                      <th className="px-2 py-2">Signup Date</th>
                      <th className="px-2 py-2">AI Employees</th>
                      <th className="px-2 py-2">Channels</th>
                      <th className="px-2 py-2">Conversations Today</th>
                      <th className="px-2 py-2">Plan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedCompanies.map((company) => (
                      <tr key={company.id} className="border-t border-white/10">
                        <td className="px-2 py-3 font-semibold">{company.companyName}</td>
                        <td className="px-2 py-3 text-white/70">{formatDate(company.signupDate)}</td>
                        <td className="px-2 py-3">{company.aiEmployeesHired}</td>
                        <td className="px-2 py-3">{company.channelsConnected}</td>
                        <td className="px-2 py-3">{company.conversationsToday}</td>
                        <td className="px-2 py-3 uppercase text-cyan-100">{company.subscriptionPlan}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : null}

        {error ? (
          <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {error}
          </p>
        ) : null}
      </main>
    </div>
  );
}
