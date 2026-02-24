"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { asCurrency, asPercent, toNumber } from "@/components/tools/tools-utils";

export function ResponseImpactClient() {
  const [leadsPerMonth, setLeadsPerMonth] = useState("700");
  const [averageDealValue, setAverageDealValue] = useState("22000");
  const [responseTimeMinutes, setResponseTimeMinutes] = useState("28");

  const result = useMemo(() => {
    const leads = toNumber(leadsPerMonth);
    const deal = toNumber(averageDealValue);
    const responseTime = toNumber(responseTimeMinutes);
    const baselineRevenue = leads * deal;

    let impactRate = 0;
    if (responseTime > 30) {
      impactRate = -0.2;
    } else if (responseTime < 5) {
      impactRate = 0.1;
    }

    const impactedRevenue = baselineRevenue * (1 + impactRate);
    const delta = impactedRevenue - baselineRevenue;

    return {
      baselineRevenue,
      impactedRevenue,
      impactRate,
      estimatedLostRevenue: Math.max(0, -delta),
      estimatedLiftRevenue: Math.max(0, delta),
    };
  }, [averageDealValue, leadsPerMonth, responseTimeMinutes]);

  return (
    <ToolsShell
      title="Response Time Revenue Impact"
      subtitle="Measure estimated revenue loss or lift based on first-response speed."
      kicker="FAST SIMPLE TOOL"
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass-card p-5">
          <label className="mb-3 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Leads per month</label>
          <input className="input" inputMode="numeric" value={leadsPerMonth} onChange={(e) => setLeadsPerMonth(e.target.value)} />

          <label className="mb-3 mt-4 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Avg deal value (INR)</label>
          <input className="input" inputMode="numeric" value={averageDealValue} onChange={(e) => setAverageDealValue(e.target.value)} />

          <label className="mb-3 mt-4 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Avg response time (minutes)</label>
          <input className="input" inputMode="decimal" value={responseTimeMinutes} onChange={(e) => setResponseTimeMinutes(e.target.value)} />
        </section>

        <section className="glass-card p-5">
          <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">RESULTS</p>
          <div className="mt-4 grid gap-3">
            <div className="glass-card-soft rounded-xl p-3">
              <p className="text-xs text-white/65">Baseline Revenue Potential</p>
              <p className="mt-1 text-2xl font-bold">{asCurrency(result.baselineRevenue)}</p>
            </div>

            <div className="glass-card-soft rounded-xl p-3">
              <p className="text-xs text-white/65">Response Speed Impact Rate</p>
              <p className="mt-1 text-2xl font-bold">{asPercent(result.impactRate * 100, 0)}</p>
            </div>

            <div className="rounded-xl border border-rose-300/30 bg-rose-500/10 p-3">
              <p className="text-xs text-rose-100/85">Estimated Lost Revenue</p>
              <p className="mt-1 text-3xl font-bold text-rose-100">{asCurrency(result.estimatedLostRevenue)}</p>
            </div>

            <div className="rounded-xl border border-emerald-300/30 bg-emerald-500/10 p-3">
              <p className="text-xs text-emerald-100/85">Estimated Lift Revenue</p>
              <p className="mt-1 text-3xl font-bold text-emerald-100">{asCurrency(result.estimatedLiftRevenue)}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/tools/deep/advanced-revenue-audit" className="btn-brand px-4 py-2 text-sm font-semibold">
              Need deeper operational intelligence?
            </Link>
            <Link href="/#ai-revenue-leakage-audit" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Run Main Calculator
            </Link>
            <a
              href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20want%20to%20improve%20response-time%20performance."
              target="_blank"
              rel="noreferrer"
              className="btn-ghost px-4 py-2 text-sm font-semibold"
            >
              WhatsApp Strategy
            </a>
          </div>
        </section>
      </div>
    </ToolsShell>
  );
}
