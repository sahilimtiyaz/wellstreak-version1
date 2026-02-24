"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { asCurrency, asNumber, clamp, toNumber } from "@/components/tools/tools-utils";

export function AiCostComparisonClient() {
  const [teamSize, setTeamSize] = useState("12");
  const [averageSalary, setAverageSalary] = useState("50000");
  const [automationPercent, setAutomationPercent] = useState("35");

  const result = useMemo(() => {
    const size = toNumber(teamSize);
    const salary = toNumber(averageSalary);
    const automation = clamp(toNumber(automationPercent), 0, 100) / 100;

    const monthlyHumanCost = size * salary;
    const optimizedCost = monthlyHumanCost * (1 - automation);
    const monthlyOptimization = monthlyHumanCost - optimizedCost;

    return {
      monthlyHumanCost,
      optimizedCost,
      monthlyOptimization,
      annualOptimization: monthlyOptimization * 12,
      automationApplied: automation * 100,
    };
  }, [automationPercent, averageSalary, teamSize]);

  return (
    <ToolsShell
      title="AI vs Human Cost Snapshot"
      subtitle="Estimate potential cost optimization from selective workflow automation."
      kicker="FAST SIMPLE TOOL"
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass-card p-5">
          <label className="mb-3 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Team size</label>
          <input className="input" inputMode="numeric" value={teamSize} onChange={(e) => setTeamSize(e.target.value)} />

          <label className="mb-3 mt-4 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Avg salary per person (INR)</label>
          <input className="input" inputMode="numeric" value={averageSalary} onChange={(e) => setAverageSalary(e.target.value)} />

          <label className="mb-3 mt-4 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Estimated automation %</label>
          <input className="input" inputMode="decimal" value={automationPercent} onChange={(e) => setAutomationPercent(e.target.value)} />
        </section>

        <section className="glass-card p-5">
          <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">RESULTS</p>
          <div className="mt-4 grid gap-3">
            <div className="glass-card-soft rounded-xl p-3">
              <p className="text-xs text-white/65">Current Monthly Human Cost</p>
              <p className="mt-1 text-2xl font-bold">{asCurrency(result.monthlyHumanCost)}</p>
            </div>
            <div className="glass-card-soft rounded-xl p-3">
              <p className="text-xs text-white/65">Projected Cost After Automation ({asNumber(result.automationApplied, 0)}%)</p>
              <p className="mt-1 text-2xl font-bold">{asCurrency(result.optimizedCost)}</p>
            </div>
            <div className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 p-3">
              <p className="text-xs text-emerald-100/85">Potential Cost Optimization</p>
              <p className="mt-1 text-3xl font-bold text-emerald-100">{asCurrency(result.monthlyOptimization)}</p>
              <p className="mt-1 text-sm text-emerald-100/85">Annual Optimization: {asCurrency(result.annualOptimization)}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/tools/deep/ai-readiness" className="btn-brand px-4 py-2 text-sm font-semibold">
              Need deeper operational intelligence?
            </Link>
            <Link href="/#ai-revenue-leakage-audit" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Run Main Calculator
            </Link>
            <a
              href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20used%20the%20AI%20vs%20Human%20Cost%20Snapshot%20and%20need%20guidance."
              target="_blank"
              rel="noreferrer"
              className="btn-ghost px-4 py-2 text-sm font-semibold"
            >
              Chat on WhatsApp
            </a>
          </div>
        </section>
      </div>
    </ToolsShell>
  );
}
