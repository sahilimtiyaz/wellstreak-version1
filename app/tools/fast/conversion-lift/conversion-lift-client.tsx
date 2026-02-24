"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { asCurrency, toNumber } from "@/components/tools/tools-utils";

export function ConversionLiftClient() {
  const [leadsPerMonth, setLeadsPerMonth] = useState("600");
  const [currentConversionRate, setCurrentConversionRate] = useState("10");
  const [improvedConversionRate, setImprovedConversionRate] = useState("14");
  const [averageDealValue, setAverageDealValue] = useState("18000");

  const result = useMemo(() => {
    const leads = toNumber(leadsPerMonth);
    const current = toNumber(currentConversionRate) / 100;
    const improved = toNumber(improvedConversionRate) / 100;
    const deal = toNumber(averageDealValue);

    const currentRevenue = leads * current * deal;
    const improvedRevenue = leads * improved * deal;
    const difference = improvedRevenue - currentRevenue;

    return {
      currentRevenue,
      improvedRevenue,
      difference,
      annualImpact: difference * 12,
    };
  }, [averageDealValue, currentConversionRate, improvedConversionRate, leadsPerMonth]);

  return (
    <ToolsShell
      title="Conversion Lift Calculator"
      subtitle="Quantify monthly and annual revenue impact from improving conversion rates."
      kicker="FAST SIMPLE TOOL"
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass-card p-5">
          <label className="mb-3 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Leads per month</label>
          <input className="input" inputMode="numeric" value={leadsPerMonth} onChange={(e) => setLeadsPerMonth(e.target.value)} />

          <label className="mb-3 mt-4 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Current conversion %</label>
          <input className="input" inputMode="decimal" value={currentConversionRate} onChange={(e) => setCurrentConversionRate(e.target.value)} />

          <label className="mb-3 mt-4 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Improved conversion %</label>
          <input className="input" inputMode="decimal" value={improvedConversionRate} onChange={(e) => setImprovedConversionRate(e.target.value)} />

          <label className="mb-3 mt-4 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Avg deal value (INR)</label>
          <input className="input" inputMode="numeric" value={averageDealValue} onChange={(e) => setAverageDealValue(e.target.value)} />
        </section>

        <section className="glass-card p-5">
          <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">RESULTS</p>
          <div className="mt-4 grid gap-3">
            <div className="glass-card-soft rounded-xl p-3">
              <p className="text-xs text-white/65">Current Revenue</p>
              <p className="mt-1 text-2xl font-bold">{asCurrency(result.currentRevenue)}</p>
            </div>
            <div className="glass-card-soft rounded-xl p-3">
              <p className="text-xs text-white/65">Improved Revenue</p>
              <p className="mt-1 text-2xl font-bold">{asCurrency(result.improvedRevenue)}</p>
            </div>
            <div className="rounded-xl border border-emerald-300/25 bg-emerald-500/10 p-3">
              <p className="text-xs text-emerald-100/85">Revenue Difference</p>
              <p className="mt-1 text-3xl font-bold text-emerald-100">{asCurrency(result.difference)}</p>
              <p className="mt-1 text-sm text-emerald-100/85">Annual Growth Impact: {asCurrency(result.annualImpact)}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/tools/deep/advanced-revenue-audit" className="btn-brand px-4 py-2 text-sm font-semibold">
              Explore Deep Professional Tools
            </Link>
            <Link href="/#ai-revenue-leakage-audit" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Run Main Calculator
            </Link>
            <a
              href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20need%20help%20improving%20conversion%20performance."
              target="_blank"
              rel="noreferrer"
              className="btn-ghost px-4 py-2 text-sm font-semibold"
            >
              Discuss on WhatsApp
            </a>
          </div>
        </section>
      </div>
    </ToolsShell>
  );
}
