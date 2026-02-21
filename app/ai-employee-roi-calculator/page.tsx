"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

export default function AiEmployeeRoiCalculatorPage() {
  const [monthlyPipeline, setMonthlyPipeline] = useState(1200000);
  const [closeRateLift, setCloseRateLift] = useState(12);
  const [hoursSaved, setHoursSaved] = useState(140);
  const [hourlyCost, setHourlyCost] = useState(650);
  const [platformCost, setPlatformCost] = useState(7499);

  const results = useMemo(() => {
    const revenueInfluence = Math.round(monthlyPipeline * (closeRateLift / 100));
    const workloadSavings = Math.round(hoursSaved * hourlyCost);
    const netGain = revenueInfluence + workloadSavings - platformCost;
    const roiPercent = platformCost > 0 ? Math.round((netGain / platformCost) * 100) : 0;
    return {
      revenueInfluence,
      workloadSavings,
      netGain,
      roiPercent,
    };
  }, [monthlyPipeline, closeRateLift, hoursSaved, hourlyCost, platformCost]);

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <h1 className="font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">AI Employee ROI Calculator</h1>
          <p className="mt-4 muted">
            Estimate monthly ROI from AI workforce deployment by combining influenced revenue and manual workload reduction.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <label className="text-sm">
              Monthly Pipeline Value (INR)
              <input className="mt-2 w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2" type="number" value={monthlyPipeline} onChange={(event) => setMonthlyPipeline(Number(event.target.value))} />
            </label>
            <label className="text-sm">
              Close Rate Lift (%)
              <input className="mt-2 w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2" type="number" value={closeRateLift} onChange={(event) => setCloseRateLift(Number(event.target.value))} />
            </label>
            <label className="text-sm">
              Monthly Hours Saved
              <input className="mt-2 w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2" type="number" value={hoursSaved} onChange={(event) => setHoursSaved(Number(event.target.value))} />
            </label>
            <label className="text-sm">
              Fully Loaded Hourly Cost (INR)
              <input className="mt-2 w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2" type="number" value={hourlyCost} onChange={(event) => setHourlyCost(Number(event.target.value))} />
            </label>
            <label className="text-sm md:col-span-2">
              Platform Cost per Month (INR)
              <input className="mt-2 w-full rounded-lg border border-white/20 bg-white/5 px-3 py-2" type="number" value={platformCost} onChange={(event) => setPlatformCost(Number(event.target.value))} />
            </label>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-white/15 bg-white/5 p-3">
              <p className="text-xs text-white/70">Revenue Influence</p>
              <p className="mt-1 text-lg font-semibold">INR {results.revenueInfluence.toLocaleString("en-IN")}</p>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/5 p-3">
              <p className="text-xs text-white/70">Workload Savings</p>
              <p className="mt-1 text-lg font-semibold">INR {results.workloadSavings.toLocaleString("en-IN")}</p>
            </div>
            <div className="rounded-lg border border-white/15 bg-white/5 p-3">
              <p className="text-xs text-white/70">Net Gain</p>
              <p className="mt-1 text-lg font-semibold">INR {results.netGain.toLocaleString("en-IN")}</p>
            </div>
            <div className="rounded-lg border border-cyan-300/30 bg-cyan-500/10 p-3">
              <p className="text-xs text-cyan-100/80">ROI %</p>
              <p className="mt-1 text-lg font-semibold text-cyan-100">{results.roiPercent}%</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
              Start 7-Day Free Trial
            </Link>
            <Link href="/ai-workforce-cost-comparison" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Compare Costs
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
