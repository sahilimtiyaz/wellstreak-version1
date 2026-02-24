"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { asCurrency, asNumber, clamp, efficiencyBand, toNumber } from "@/components/tools/tools-utils";

export function PayrollEfficiencyClient() {
  const [salesTeamSize, setSalesTeamSize] = useState("8");
  const [averageMonthlySalary, setAverageMonthlySalary] = useState("45000");
  const [revenuePerRep, setRevenuePerRep] = useState("240000");

  const result = useMemo(() => {
    const size = toNumber(salesTeamSize);
    const salary = toNumber(averageMonthlySalary);
    const revenue = toNumber(revenuePerRep);

    const totalPayroll = size * salary;
    const totalRevenue = size * revenue;
    const ratio = totalPayroll > 0 ? totalRevenue / totalPayroll : 0;
    const score = clamp(ratio * 18, 0, 100);

    return {
      totalPayroll,
      totalRevenue,
      ratio,
      score,
      band: efficiencyBand(score),
    };
  }, [averageMonthlySalary, revenuePerRep, salesTeamSize]);

  return (
    <ToolsShell
      title="Payroll Burn Estimator"
      subtitle="Evaluate payroll pressure and sales productivity efficiency at team level."
      kicker="FAST SIMPLE TOOL"
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass-card p-5">
          <label className="mb-3 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Sales team size</label>
          <input className="input" inputMode="numeric" value={salesTeamSize} onChange={(e) => setSalesTeamSize(e.target.value)} />

          <label className="mb-3 mt-4 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Avg monthly salary (INR)</label>
          <input className="input" inputMode="numeric" value={averageMonthlySalary} onChange={(e) => setAverageMonthlySalary(e.target.value)} />

          <label className="mb-3 mt-4 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Revenue generated per rep (INR)</label>
          <input className="input" inputMode="numeric" value={revenuePerRep} onChange={(e) => setRevenuePerRep(e.target.value)} />
        </section>

        <section className="glass-card p-5">
          <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">RESULTS</p>
          <div className="mt-4 grid gap-3">
            <div className="glass-card-soft rounded-xl p-3">
              <p className="text-xs text-white/65">Total Payroll Cost</p>
              <p className="mt-1 text-2xl font-bold">{asCurrency(result.totalPayroll)}</p>
            </div>
            <div className="glass-card-soft rounded-xl p-3">
              <p className="text-xs text-white/65">Total Revenue Generated</p>
              <p className="mt-1 text-2xl font-bold">{asCurrency(result.totalRevenue)}</p>
            </div>
            <div className="rounded-xl border border-cyan-300/25 bg-cyan-500/10 p-3">
              <p className="text-xs text-cyan-100/85">Revenue-to-Salary Ratio</p>
              <p className="mt-1 text-3xl font-bold text-cyan-100">{asNumber(result.ratio, 2)}x</p>
              <p className="mt-1 text-sm text-cyan-100/85">Efficiency Score: {asNumber(result.score, 0)} / 100 ({result.band})</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/tools/deep/sales-efficiency" className="btn-brand px-4 py-2 text-sm font-semibold">
              Open Sales Efficiency Index
            </Link>
            <Link href="/#ai-revenue-leakage-audit" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Run Main Calculator
            </Link>
            <a
              href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20used%20the%20Payroll%20Burn%20Estimator%20and%20need%20a%20custom%20plan."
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
