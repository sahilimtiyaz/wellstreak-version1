"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { asCurrency, asPercent, toNumber } from "@/components/tools/tools-utils";

export function RevenueLeakageMiniClient() {
  const [leadsPerMonth, setLeadsPerMonth] = useState("500");
  const [conversionRate, setConversionRate] = useState("12");
  const [averageDealValue, setAverageDealValue] = useState("25000");

  const result = useMemo(() => {
    const leads = toNumber(leadsPerMonth);
    const conversion = toNumber(conversionRate) / 100;
    const dealValue = toNumber(averageDealValue);

    const currentRevenue = leads * conversion * dealValue;
    const improvedRevenue = leads * (conversion * 1.1) * dealValue;
    const monthlyGap = Math.max(0, improvedRevenue - currentRevenue);
    const annualGap = monthlyGap * 12;

    return {
      currentRevenue,
      improvedRevenue,
      monthlyGap,
      annualGap,
      improvedConversion: conversion * 1.1 * 100,
    };
  }, [averageDealValue, conversionRate, leadsPerMonth]);

  return (
    <ToolsShell
      title="Revenue Leakage Mini Calculator"
      subtitle="Fast snapshot of conversion-linked monthly and annual revenue gap."
      kicker="FAST SIMPLE TOOL"
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="glass-card p-5">
          <label className="mb-3 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Leads per month</label>
          <input className="input" inputMode="numeric" value={leadsPerMonth} onChange={(e) => setLeadsPerMonth(e.target.value)} />

          <label className="mb-3 mt-4 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Conversion %</label>
          <input className="input" inputMode="decimal" value={conversionRate} onChange={(e) => setConversionRate(e.target.value)} />

          <label className="mb-3 mt-4 block text-xs font-semibold tracking-[0.08em] text-cyan-100">Avg deal value (INR)</label>
          <input className="input" inputMode="numeric" value={averageDealValue} onChange={(e) => setAverageDealValue(e.target.value)} />
        </section>

        <section className="glass-card p-5">
          <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">RESULTS</p>
          <div className="mt-4 grid gap-3">
            <div className="glass-card-soft rounded-xl p-3">
              <p className="text-xs text-white/65">Current Monthly Revenue</p>
              <p className="mt-1 text-2xl font-bold">{asCurrency(result.currentRevenue)}</p>
            </div>
            <div className="glass-card-soft rounded-xl p-3">
              <p className="text-xs text-white/65">Improved Conversion Scenario ({asPercent(result.improvedConversion)})</p>
              <p className="mt-1 text-2xl font-bold">{asCurrency(result.improvedRevenue)}</p>
            </div>
            <div className="rounded-xl border border-rose-300/30 bg-rose-500/10 p-3">
              <p className="text-xs text-rose-100/85">Monthly Revenue Gap</p>
              <p className="mt-1 text-3xl font-bold text-rose-100">{asCurrency(result.monthlyGap)}</p>
              <p className="mt-1 text-sm text-rose-100/85">Annual Gap: {asCurrency(result.annualGap)}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/tools/deep/advanced-revenue-audit" className="btn-brand px-4 py-2 text-sm font-semibold">
              Need deeper operational intelligence?
            </Link>
            <Link href="/#ai-revenue-leakage-audit" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Run Advanced Revenue Audit
            </Link>
            <a
              href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20used%20the%20Revenue%20Leakage%20Mini%20Calculator%20and%20need%20guidance."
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
