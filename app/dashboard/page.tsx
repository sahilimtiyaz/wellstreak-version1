"use client";

import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { AI_ROLES } from "@/lib/constants";

type Summary = {
  activeEmployees: number;
  conversationCount: number;
  avgResponseTimeMs: number;
  planStatus: string;
  trialEndsAt: string | null;
};

type EmployeeRecord = {
  id: string;
  role: "sales" | "support" | "hr";
  tone: string;
  is_active: boolean;
  created_at: string;
};

export default function DashboardPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Replace these with authenticated context in production.
  const companyId = "demo-company";

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);

      const [summaryRes, employeeRes] = await Promise.all([
        fetch("/api/analytics/summary", { headers: { "x-company-id": companyId } }),
        fetch("/api/employees/list", { headers: { "x-company-id": companyId } }),
      ]);

      if (!summaryRes.ok || !employeeRes.ok) {
        setError("Unable to load dashboard data. Configure your company context header/session.");
        setLoading(false);
        return;
      }

      const summaryPayload = (await summaryRes.json()) as { data: Summary };
      const employeePayload = (await employeeRes.json()) as { data: EmployeeRecord[] };
      setSummary(summaryPayload.data);
      setEmployees(employeePayload.data);
      setLoading(false);
    };

    void load();
  }, []);

  const cards = useMemo(
    () => [
      { title: "Active AI Employees", value: summary?.activeEmployees ?? 0 },
      { title: "Conversation Count", value: summary?.conversationCount ?? 0 },
      { title: "Avg Response Time", value: `${summary?.avgResponseTimeMs ?? 0} ms` },
      { title: "Plan Status", value: summary?.planStatus ?? "trial" },
    ],
    [summary],
  );

  return (
    <div className="app-shell min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-6 pb-20 pt-10">
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">Control Center</p>
            <h1 className="mt-1 text-4xl font-bold">AI Workforce Dashboard</h1>
            <p className="mt-2 text-[var(--ink-muted)]">
              Active employees, conversation analytics, integrations, plan status, and referral readiness.
            </p>
          </div>
        </section>

        <section className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <article key={card.title} className="card p-5">
              <p className="text-sm text-[var(--ink-muted)]">{card.title}</p>
              <p className="mt-1 text-3xl font-bold">{card.value}</p>
            </article>
          ))}
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-3">
          <article className="card p-6 lg:col-span-2">
            <h2 className="text-xl font-bold">AI Employees</h2>
            <p className="mt-1 text-sm text-[var(--ink-muted)]">
              Sales, Support, and HR employees with role rules, tone behavior, and activation status.
            </p>

            {loading ? <p className="mt-4 text-sm text-[var(--ink-muted)]">Loading...</p> : null}
            {error ? <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}

            {!loading && !error ? (
              <div className="mt-4 space-y-3">
                {employees.length > 0 ? (
                  employees.map((employee) => (
                    <div key={employee.id} className="rounded-lg border border-[var(--border)] bg-white p-4">
                      <p className="font-semibold uppercase">{employee.role} AI</p>
                      <p className="mt-1 text-sm text-[var(--ink-muted)]">Tone: {employee.tone}</p>
                      <p className="mt-1 text-xs text-[var(--ink-muted)]">
                        Status: {employee.is_active ? "Active" : "Paused"}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="rounded-lg border border-dashed border-[var(--border)] p-4 text-sm text-[var(--ink-muted)]">
                    No employees created yet. Use the employee API endpoints to add Sales/Support/HR roles.
                  </p>
                )}
              </div>
            ) : null}
          </article>

          <article className="card p-6">
            <h2 className="text-xl font-bold">Quick Actions</h2>
            <div className="mt-4 grid gap-2">
              <button className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-left text-sm">
                Connect Website Chat
              </button>
              <button className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-left text-sm">
                Configure WhatsApp (Phase 2)
              </button>
              <button className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-left text-sm">
                Open Referral Dashboard
              </button>
              <button className="rounded-lg border border-[var(--border)] bg-white px-3 py-2 text-left text-sm">
                Billing and Plan Management
              </button>
            </div>
            <div className="mt-6 rounded-lg bg-[var(--surface-strong)] p-4">
              <p className="text-xs uppercase tracking-wide text-[var(--brand)]">Phase 1 Roles</p>
              <ul className="mt-2 space-y-1 text-sm text-[var(--ink-muted)]">
                {AI_ROLES.map((role) => (
                  <li key={role.value}>
                    {role.label}: {role.description}
                  </li>
                ))}
              </ul>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
