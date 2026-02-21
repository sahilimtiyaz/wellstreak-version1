"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

export default function AiWorkforceCostComparisonPage() {
  const [humanTeamCost, setHumanTeamCost] = useState(240000);
  const [aiPlanCost, setAiPlanCost] = useState(7499);
  const [additionalOpsCost, setAdditionalOpsCost] = useState(18000);

  const summary = useMemo(() => {
    const aiTotal = aiPlanCost + additionalOpsCost;
    const monthlySavings = humanTeamCost - aiTotal;
    const annualSavings = monthlySavings * 12;
    const savingsPercent = humanTeamCost > 0 ? Math.round((monthlySavings / humanTeamCost) * 100) : 0;
    return {
      aiTotal,
      monthlySavings,
      annualSavings,
      savingsPercent,
    };
  }, [humanTeamCost, aiPlanCost, additionalOpsCost]);

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <h1 className="font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">AI Workforce Cost Comparison Tool</h1>
          <p className="mt-4 muted">
            Compare your current staffing spend with an AI workforce operating model and evaluate expected monthly and annual savings.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <label className="text-sm">
              Current Human Team Cost / Month (INR)
              <input className="mt-2 w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2" type="number" value={humanTeamCost} onChange={(event) => setHumanTeamCost(Number(event.target.value))} />
            </label>
            <label className="text-sm">
              AI Plan Cost / Month (INR)
              <input className="mt-2 w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2" type="number" value={aiPlanCost} onChange={(event) => setAiPlanCost(Number(event.target.value))} />
            </label>
            <label className="text-sm">
              Additional Ops Cost / Month (INR)
              <input className="mt-2 w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2" type="number" value={additionalOpsCost} onChange={(event) => setAdditionalOpsCost(Number(event.target.value))} />
            </label>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-white/15 bg-white/5 p-3">
              <p className="text-xs text-white/70">AI Workforce Cost</p>
              <p className="mt-1 text-lg font-semibold">INR {summary.aiTotal.toLocaleString("en-IN")}</p>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/5 p-3">
              <p className="text-xs text-white/70">Monthly Savings</p>
              <p className="mt-1 text-lg font-semibold">INR {summary.monthlySavings.toLocaleString("en-IN")}</p>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/5 p-3">
              <p className="text-xs text-white/70">Annual Savings</p>
              <p className="mt-1 text-lg font-semibold">INR {summary.annualSavings.toLocaleString("en-IN")}</p>
            </div>
            <div className="rounded-lg border border-cyan-300/30 bg-cyan-500/10 p-3">
              <p className="text-xs text-cyan-100/80">Savings %</p>
              <p className="mt-1 text-lg font-semibold text-cyan-100">{summary.savingsPercent}%</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
              Start 7-Day Free Trial
            </Link>
            <Link href="/ai-readiness-audit" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Take AI Readiness Audit
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

