"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/app/components/site-header";
import { loadClientCompanyContext, type ClientCompanyContext } from "@/lib/client-context";
import { supabase } from "@/lib/supabase";
import type { EmployeeRole, IntegrationPlatform, TrainingKnowledgeType } from "@/lib/types";

type Summary = {
  activeEmployees: number;
  conversationCount: number;
  avgResponseTimeMs: number;
  planStatus: string;
  trialEndsAt: string | null;
};

type EmployeeRow = {
  id: string;
  role: EmployeeRole;
  tone: string;
  is_active: boolean;
};

type IntegrationRow = {
  id: string;
  platform: IntegrationPlatform;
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

const employeeRoles: EmployeeRole[] = ["sales", "support", "hr"];
const integrationPlatforms: IntegrationPlatform[] = ["webchat", "whatsapp", "instagram", "facebook", "telegram"];
const trainingTypes: TrainingKnowledgeType[] = [
  "company_description",
  "service",
  "pricing",
  "faq",
  "objection_handling",
  "sales_script",
  "hr_screening",
  "policy",
];

function toLabel(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

function toList(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function DashboardPage() {
  const router = useRouter();

  const [context, setContext] = useState<ClientCompanyContext | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [employees, setEmployees] = useState<EmployeeRow[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationRow[]>([]);
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [hireRole, setHireRole] = useState<EmployeeRole>("sales");
  const [hireTone, setHireTone] = useState("professional");
  const [hireAllowedActions, setHireAllowedActions] = useState("");
  const [hireEscalationRules, setHireEscalationRules] = useState("");
  const [hirePlatformRules, setHirePlatformRules] = useState("");

  const [trainingEmployeeId, setTrainingEmployeeId] = useState("");
  const [trainingType, setTrainingType] = useState<TrainingKnowledgeType>("faq");
  const [trainingContent, setTrainingContent] = useState("");

  const [integrationPlatform, setIntegrationPlatform] = useState<IntegrationPlatform>("webchat");
  const [integrationToken, setIntegrationToken] = useState("");

  const [workingAction, setWorkingAction] = useState<"hire" | "train" | "integrate" | "toggle" | null>(null);

  const headers = useMemo(() => {
    if (!context?.companyId) {
      return null;
    }

    return {
      "x-company-id": context.companyId,
      "x-user-id": context.userId,
    };
  }, [context]);

  const trialDaysLeft = useMemo(() => {
    if (!summary?.trialEndsAt) {
      return null;
    }
    const end = new Date(summary.trialEndsAt).getTime();
    const diff = end - Date.now();
    if (Number.isNaN(diff)) {
      return null;
    }
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }, [summary?.trialEndsAt]);

  const fetchAll = useCallback(async () => {
    if (!headers) {
      return;
    }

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

    setSummary(summaryData.data);
    setEmployees(employeeData.data);
    setIntegrations(integrationData.data);
    setConversations(conversationData.data);
    setError(null);
  }, [headers]);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      setLoading(true);
      const ctx = await loadClientCompanyContext();
      if (!active) {
        return;
      }

      if (!ctx) {
        router.replace("/login");
        return;
      }

      if (!ctx.companyId) {
        router.replace("/signup");
        return;
      }

      setContext(ctx);
      setLoading(false);
    };

    void bootstrap();
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!trainingEmployeeId && employees[0]?.id) {
      setTrainingEmployeeId(employees[0].id);
    }
  }, [employees, trainingEmployeeId]);

  useEffect(() => {
    if (!headers) {
      return;
    }

    let active = true;

    const sync = async () => {
      await fetchAll();
      if (!active) {
        return;
      }
    };

    void sync();

    const channel = supabase
      .channel(`dashboard-live-${headers["x-company-id"]}`)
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
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "integrations", filter: `company_id=eq.${headers["x-company-id"]}` },
        () => {
          void fetchAll();
        },
      )
      .subscribe();

    const interval = setInterval(() => {
      void fetchAll();
    }, 20000);

    return () => {
      active = false;
      clearInterval(interval);
      void supabase.removeChannel(channel);
    };
  }, [fetchAll, headers]);

  const submitHireEmployee = async () => {
    if (!headers) {
      return;
    }

    setWorkingAction("hire");
    setActionError(null);
    setActionMessage(null);

    const response = await fetch("/api/employees/create", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        role: hireRole,
        tone: hireTone.trim() || "professional",
        allowedActions: toList(hireAllowedActions),
        escalationRules: toList(hireEscalationRules),
        platformRules: toList(hirePlatformRules),
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setActionError(payload.error?.message ?? "Failed to hire employee.");
      setWorkingAction(null);
      return;
    }

    setHireAllowedActions("");
    setHireEscalationRules("");
    setHirePlatformRules("");
    setActionMessage(`${toLabel(hireRole)} AI hired successfully.`);
    await fetchAll();
    setWorkingAction(null);
  };

  const submitTraining = async () => {
    if (!headers || !trainingEmployeeId || !trainingContent.trim()) {
      setActionError("Select an employee and add training content.");
      return;
    }

    setWorkingAction("train");
    setActionError(null);
    setActionMessage(null);

    const response = await fetch("/api/training/add", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        employeeId: trainingEmployeeId,
        knowledgeType: trainingType,
        content: trainingContent.trim(),
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setActionError(payload.error?.message ?? "Failed to train employee.");
      setWorkingAction(null);
      return;
    }

    setTrainingContent("");
    setActionMessage("Training data saved.");
    setWorkingAction(null);
  };

  const submitIntegration = async () => {
    if (!headers) {
      return;
    }

    setWorkingAction("integrate");
    setActionError(null);
    setActionMessage(null);

    const response = await fetch("/api/integrations/connect", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        platform: integrationPlatform,
        accessToken: integrationToken.trim() || undefined,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setActionError(payload.error?.message ?? "Failed to connect integration.");
      setWorkingAction(null);
      return;
    }

    setIntegrationToken("");
    setActionMessage(`${toLabel(integrationPlatform)} connected.`);
    await fetchAll();
    setWorkingAction(null);
  };

  const toggleIntegration = async (platform: IntegrationPlatform, isActive: boolean) => {
    if (!headers) {
      return;
    }

    setWorkingAction("toggle");
    setActionError(null);
    setActionMessage(null);

    const response = await fetch("/api/integrations/toggle", {
      method: "PUT",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        platform,
        isActive: !isActive,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setActionError(payload.error?.message ?? "Failed to update integration.");
      setWorkingAction(null);
      return;
    }

    setActionMessage(`${toLabel(platform)} ${isActive ? "disabled" : "enabled"}.`);
    await fetchAll();
    setWorkingAction(null);
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="grid gap-4 lg:grid-cols-3">
          <article className="glass-card p-5 sm:p-6 lg:col-span-2">
            <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">COMMAND CENTER</p>
            <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Realtime AI Workforce Dashboard</h1>
            <p className="mt-3 muted">
              Hire AI Employees, train them with company rules, and connect channels from one control panel.
            </p>
            {context?.fullName ? <p className="mt-3 text-sm muted">Signed in as {context.fullName}</p> : null}
          </article>
          <article className="glass-card p-5 sm:p-6">
            <p className="text-xs font-semibold tracking-[0.15em] text-cyan-300">STATUS</p>
            <p className="mt-2 text-sm muted">{loading ? "Loading..." : "Live"}</p>
            <p className="mt-2 text-sm muted">Plan: {summary?.planStatus ?? "trial"}</p>
            <p className="text-sm muted">Trial ends: {summary?.trialEndsAt ? new Date(summary.trialEndsAt).toLocaleDateString() : "N/A"}</p>
            {trialDaysLeft !== null ? <p className="mt-1 text-xs text-cyan-200">Trial days left: {trialDaysLeft}</p> : null}
          </article>
        </section>

        <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric title="Active AI Employees" value={summary?.activeEmployees ?? 0} />
          <Metric title="Conversations" value={summary?.conversationCount ?? 0} />
          <Metric title="Avg Response" value={`${summary?.avgResponseTimeMs ?? 0}ms`} />
          <Metric title="Live Integrations" value={integrations.filter((item) => item.is_active).length} />
        </section>

        {error ? <p className="mt-6 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
        {actionError ? <p className="mt-3 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{actionError}</p> : null}
        {actionMessage ? (
          <p className="mt-3 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{actionMessage}</p>
        ) : null}

        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          <article className="glass-card p-4 sm:p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Hire Employee</h2>
            <p className="mt-1 text-xs muted">Create Sales, Support, or HR AI under your 7-day trial workspace.</p>
            <div className="mt-3 space-y-2">
              <label className="text-xs muted">Role</label>
              <select className="input" value={hireRole} onChange={(event) => setHireRole(event.target.value as EmployeeRole)}>
                {employeeRoles.map((role) => (
                  <option key={role} value={role}>
                    {toLabel(role)} AI
                  </option>
                ))}
              </select>
              <label className="text-xs muted">Tone</label>
              <input className="input" value={hireTone} onChange={(event) => setHireTone(event.target.value)} placeholder="professional" />
              <label className="text-xs muted">Allowed actions (comma-separated)</label>
              <input
                className="input"
                value={hireAllowedActions}
                onChange={(event) => setHireAllowedActions(event.target.value)}
                placeholder="capture lead, share pricing"
              />
              <label className="text-xs muted">Escalation rules (comma-separated)</label>
              <input
                className="input"
                value={hireEscalationRules}
                onChange={(event) => setHireEscalationRules(event.target.value)}
                placeholder="refund request, legal query"
              />
              <label className="text-xs muted">Platform behavior rules (comma-separated)</label>
              <input
                className="input"
                value={hirePlatformRules}
                onChange={(event) => setHirePlatformRules(event.target.value)}
                placeholder="short replies on whatsapp"
              />
              <button
                type="button"
                onClick={() => void submitHireEmployee()}
                disabled={workingAction !== null}
                className="btn-brand w-full px-4 py-2 text-sm disabled:opacity-50"
              >
                {workingAction === "hire" ? "Hiring..." : "Hire AI Employee"}
              </button>
            </div>
          </article>

          <article className="glass-card p-4 sm:p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Train Employee</h2>
            <p className="mt-1 text-xs muted">Add structured data so AI responses stay business-specific.</p>
            <div className="mt-3 space-y-2">
              <label className="text-xs muted">Employee</label>
              <select
                className="input"
                value={trainingEmployeeId}
                onChange={(event) => setTrainingEmployeeId(event.target.value)}
                disabled={employees.length === 0}
              >
                {employees.length === 0 ? <option value="">No employee available</option> : null}
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {toLabel(employee.role)} AI ({employee.tone})
                  </option>
                ))}
              </select>
              <label className="text-xs muted">Knowledge type</label>
              <select
                className="input"
                value={trainingType}
                onChange={(event) => setTrainingType(event.target.value as TrainingKnowledgeType)}
              >
                {trainingTypes.map((type) => (
                  <option key={type} value={type}>
                    {toLabel(type)}
                  </option>
                ))}
              </select>
              <label className="text-xs muted">Training content</label>
              <textarea
                className="input h-28"
                value={trainingContent}
                onChange={(event) => setTrainingContent(event.target.value)}
                placeholder="Write FAQs, objection handling, scripts, or policies..."
              />
              <button
                type="button"
                onClick={() => void submitTraining()}
                disabled={workingAction !== null || employees.length === 0}
                className="btn-brand w-full px-4 py-2 text-sm disabled:opacity-50"
              >
                {workingAction === "train" ? "Saving..." : "Save Training Data"}
              </button>
            </div>
          </article>

          <article className="glass-card p-4 sm:p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Integrate Channels</h2>
            <p className="mt-1 text-xs muted">Connect once, then route messages to the right AI employee automatically.</p>
            <div className="mt-3 space-y-2">
              <label className="text-xs muted">Platform</label>
              <select
                className="input"
                value={integrationPlatform}
                onChange={(event) => setIntegrationPlatform(event.target.value as IntegrationPlatform)}
              >
                {integrationPlatforms.map((platform) => (
                  <option key={platform} value={platform}>
                    {toLabel(platform)}
                  </option>
                ))}
              </select>
              <label className="text-xs muted">Access token (optional)</label>
              <input
                className="input"
                value={integrationToken}
                onChange={(event) => setIntegrationToken(event.target.value)}
                placeholder="Paste API token if available"
              />
              <button
                type="button"
                onClick={() => void submitIntegration()}
                disabled={workingAction !== null}
                className="btn-brand w-full px-4 py-2 text-sm disabled:opacity-50"
              >
                {workingAction === "integrate" ? "Connecting..." : "Connect Platform"}
              </button>
            </div>
          </article>
        </section>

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
            <h3 className="font-[var(--font-space-grotesk)] text-xl font-bold">Integration Status</h3>
            <div className="mt-3 space-y-2">
              {integrations.length === 0 ? <p className="text-sm muted">No integrations connected.</p> : null}
              {integrations.map((integration) => (
                <div key={integration.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#2a3c65] px-3 py-2 text-sm">
                  <span className="uppercase">{integration.platform}</span>
                  <div className="flex items-center gap-2">
                    <span className={integration.is_active ? "text-emerald-300" : "text-rose-300"}>
                      {integration.is_active ? "Connected" : "Disabled"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleIntegration(integration.platform, integration.is_active)}
                      disabled={workingAction !== null}
                      className="btn-ghost px-2 py-1 text-xs disabled:opacity-50"
                    >
                      {integration.is_active ? "Disable" : "Enable"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </article>

          <article className="glass-card p-4 sm:p-5">
            <h3 className="font-[var(--font-space-grotesk)] text-xl font-bold">Quick Actions</h3>
            <div className="mt-3 grid gap-2 text-sm">
              <Link href="/chat" className="btn-ghost break-words px-3 py-2 text-left">
                Open AI Chat Engine
              </Link>
              <Link href="/pricing" className="btn-ghost break-words px-3 py-2 text-left">
                Manage Billing and Plans
              </Link>
              <Link href="/support" className="btn-ghost break-words px-3 py-2 text-left">
                Access Help Center
              </Link>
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
