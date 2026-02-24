"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { asCurrency, asNumber, clamp, efficiencyBand, toNumber } from "@/components/tools/tools-utils";

const STEPS = ["Revenue Inputs", "Cost Inputs", "Customer Metrics"] as const;

function riskLabel(score: number) {
  if (score < 35) return "High Risk";
  if (score < 55) return "Elevated";
  if (score < 75) return "Moderate";
  return "Controlled";
}

export function SalesEfficiencyClient() {
  const [step, setStep] = useState(0);

  const [revenue, setRevenue] = useState("3200000");
  const [teamSize, setTeamSize] = useState("12");

  const [salesCost, setSalesCost] = useState("620000");
  const [marketingCost, setMarketingCost] = useState("420000");

  const [cac, setCac] = useState("18000");
  const [ltv, setLtv] = useState("96000");

  const output = useMemo(() => {
    const rev = toNumber(revenue);
    const team = Math.max(1, toNumber(teamSize));
    const sCost = toNumber(salesCost);
    const mCost = toNumber(marketingCost);
    const customerAcqCost = toNumber(cac);
    const lifetimeValue = toNumber(ltv);

    const revenuePerEmployee = rev / team;
    const totalGoToMarketCost = sCost + mCost;
    const efficiencyRatio = totalGoToMarketCost > 0 ? rev / totalGoToMarketCost : 0;
    const paybackMonths = lifetimeValue > 0 ? customerAcqCost / (lifetimeValue / 12) : 0;
    const ltvCac = customerAcqCost > 0 ? lifetimeValue / customerAcqCost : 0;

    const efficiencyScore = clamp(
      efficiencyRatio * 30 + ltvCac * 15 + (revenuePerEmployee / 100000) * 18 - paybackMonths * 4,
      0,
      100,
    );
    const riskScore = clamp(100 - efficiencyScore, 0, 100);

    return {
      revenuePerEmployee,
      totalGoToMarketCost,
      efficiencyRatio,
      paybackMonths,
      ltvCac,
      efficiencyScore,
      riskScore,
      riskLabel: riskLabel(riskScore),
      efficiencyBand: efficiencyBand(efficiencyScore),
    };
  }, [cac, ltv, marketingCost, revenue, salesCost, teamSize]);

  const isLastStep = step === STEPS.length - 1;

  return (
    <ToolsShell
      title="Sales Efficiency Index"
      subtitle="Structured financial model for sales productivity, CAC payback, and operating risk."
      kicker="DEEP PROFESSIONAL TOOL"
    >
      <section className="glass-card p-5 sm:p-6">
        <div className="flex flex-wrap gap-2">
          {STEPS.map((stepLabel, index) => (
            <button
              key={stepLabel}
              type="button"
              onClick={() => setStep(index)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                step === index
                  ? "border-cyan-300/55 bg-cyan-500/20 text-cyan-100"
                  : "border-white/20 bg-white/5 text-white/70"
              }`}
            >
              {index + 1}. {stepLabel}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {step === 0 ? (
            <>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Revenue (INR)</span>
                <input className="input" inputMode="numeric" value={revenue} onChange={(e) => setRevenue(e.target.value)} />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Team size</span>
                <input className="input" inputMode="numeric" value={teamSize} onChange={(e) => setTeamSize(e.target.value)} />
              </label>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Sales cost (INR)</span>
                <input className="input" inputMode="numeric" value={salesCost} onChange={(e) => setSalesCost(e.target.value)} />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Marketing cost (INR)</span>
                <input className="input" inputMode="numeric" value={marketingCost} onChange={(e) => setMarketingCost(e.target.value)} />
              </label>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">CAC (INR)</span>
                <input className="input" inputMode="numeric" value={cac} onChange={(e) => setCac(e.target.value)} />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">LTV (INR)</span>
                <input className="input" inputMode="numeric" value={ltv} onChange={(e) => setLtv(e.target.value)} />
              </label>
            </>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStep((prev) => Math.max(0, prev - 1))}
            disabled={step === 0}
            className={`btn-ghost px-4 py-2 text-sm font-semibold ${step === 0 ? "opacity-50" : ""}`}
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setStep((prev) => Math.min(STEPS.length - 1, prev + 1))}
            disabled={isLastStep}
            className={`btn-brand px-4 py-2 text-sm font-semibold ${isLastStep ? "opacity-50" : ""}`}
          >
            Next
          </button>
        </div>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="glass-card-soft rounded-xl p-4">
          <p className="text-xs text-white/65">Revenue per employee</p>
          <p className="mt-1 text-xl font-semibold">{asCurrency(output.revenuePerEmployee)}</p>
        </article>
        <article className="glass-card-soft rounded-xl p-4">
          <p className="text-xs text-white/65">CAC payback period</p>
          <p className="mt-1 text-xl font-semibold">{asNumber(output.paybackMonths, 1)} months</p>
        </article>
        <article className="glass-card-soft rounded-xl p-4">
          <p className="text-xs text-white/65">Efficiency ratio</p>
          <p className="mt-1 text-xl font-semibold">{asNumber(output.efficiencyRatio, 2)}x</p>
        </article>
        <article className="glass-card-soft rounded-xl p-4">
          <p className="text-xs text-white/65">LTV:CAC ratio</p>
          <p className="mt-1 text-xl font-semibold">{asNumber(output.ltvCac, 2)}x</p>
        </article>
      </section>

      <section className="mt-6 rounded-xl border border-rose-300/30 bg-rose-500/10 p-5">
        <p className="text-xs font-semibold tracking-[0.12em] text-rose-100/90">RISK INDICATOR</p>
        <p className="mt-2 text-4xl font-bold text-white">{asNumber(output.riskScore, 0)} / 100</p>
        <p className="mt-1 text-sm text-rose-100/85">
          {output.riskLabel} | Efficiency profile: {output.efficiencyBand}
        </p>
      </section>

      <section className="mt-6 rounded-xl border border-cyan-300/25 bg-cyan-500/10 p-5">
        <h3 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Get Custom AI Workforce Plan</h3>
        <p className="mt-2 text-sm text-white/80">
          Convert these metrics into a practical sales operating model with role-based AI execution.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20completed%20the%20Sales%20Efficiency%20Index%20and%20want%20a%20custom%20strategy."
            target="_blank"
            rel="noreferrer"
            className="btn-brand px-4 py-2 text-sm font-semibold"
          >
            Get Custom AI Workforce Plan
          </a>
          <Link href="/#ai-revenue-leakage-audit" className="btn-ghost px-4 py-2 text-sm font-semibold">
            Run Main Calculator
          </Link>
        </div>
      </section>
    </ToolsShell>
  );
}

