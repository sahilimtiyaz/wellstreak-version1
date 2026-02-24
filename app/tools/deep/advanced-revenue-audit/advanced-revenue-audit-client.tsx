"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { asCurrency, asNumber, asPercent, clamp, toNumber } from "@/components/tools/tools-utils";

type StepKey = "revenue" | "marketing" | "team" | "retention" | "cost";

const STEP_ORDER: Array<{ key: StepKey; label: string }> = [
  { key: "revenue", label: "Step 1 - Revenue" },
  { key: "marketing", label: "Step 2 - Marketing" },
  { key: "team", label: "Step 3 - Team" },
  { key: "retention", label: "Step 4 - Retention" },
  { key: "cost", label: "Step 5 - Cost" },
];

export function AdvancedRevenueAuditClient() {
  const [stepIndex, setStepIndex] = useState(0);

  const [leadsPerMonth, setLeadsPerMonth] = useState("1000");
  const [conversionRate, setConversionRate] = useState("11");
  const [dealValue, setDealValue] = useState("24000");

  const [leadDropOffRate, setLeadDropOffRate] = useState("18");
  const [marketingSpend, setMarketingSpend] = useState("350000");

  const [teamSize, setTeamSize] = useState("10");
  const [salaryPerRep, setSalaryPerRep] = useState("48000");
  const [productivityWasteRate, setProductivityWasteRate] = useState("22");

  const [monthlyRevenue, setMonthlyRevenue] = useState("2600000");
  const [churnRate, setChurnRate] = useState("5");
  const [targetChurnRate, setTargetChurnRate] = useState("2");

  const [supportTickets, setSupportTickets] = useState("420");
  const [supportCostPerTicket, setSupportCostPerTicket] = useState("380");
  const [responseDelayPenaltyRate, setResponseDelayPenaltyRate] = useState("16");

  const result = useMemo(() => {
    const leads = toNumber(leadsPerMonth);
    const conversion = toNumber(conversionRate) / 100;
    const avgDeal = toNumber(dealValue);
    const dropOff = toNumber(leadDropOffRate) / 100;
    const spend = toNumber(marketingSpend);
    const reps = toNumber(teamSize);
    const salary = toNumber(salaryPerRep);
    const productivityWaste = toNumber(productivityWasteRate) / 100;
    const revenue = toNumber(monthlyRevenue);
    const churn = toNumber(churnRate) / 100;
    const targetChurn = toNumber(targetChurnRate) / 100;
    const tickets = toNumber(supportTickets);
    const ticketCost = toNumber(supportCostPerTicket);
    const delayPenalty = toNumber(responseDelayPenaltyRate) / 100;

    const leadDropOffLoss = leads * dropOff * conversion * avgDeal;
    const benchmarkConversion = 0.15;
    const conversionInefficiency = leads * Math.max(0, benchmarkConversion - conversion) * avgDeal;
    const salaryInefficiency = reps * salary * productivityWaste;
    const retentionDecayImpact = revenue * Math.max(0, churn - targetChurn);
    const costRiskImpact = tickets * ticketCost * delayPenalty;
    const marketingInefficiency = spend * Math.min(0.35, dropOff * 0.9);

    const totalMonthlyLeakage =
      leadDropOffLoss +
      conversionInefficiency +
      salaryInefficiency +
      retentionDecayImpact +
      costRiskImpact +
      marketingInefficiency;
    const totalAnnualLeakage = totalMonthlyLeakage * 12;

    const baselinePotential = Math.max(1, leads * avgDeal * benchmarkConversion);
    const riskScore = clamp(
      (totalMonthlyLeakage / baselinePotential) * 100 +
        (dropOff * 100) * 0.35 +
        (productivityWaste * 100) * 0.25 +
        (churn * 100) * 0.4,
      0,
      100,
    );

    return {
      leadDropOffLoss,
      conversionInefficiency,
      salaryInefficiency,
      retentionDecayImpact,
      costRiskImpact,
      marketingInefficiency,
      totalMonthlyLeakage,
      totalAnnualLeakage,
      riskScore,
    };
  }, [
    churnRate,
    conversionRate,
    dealValue,
    leadDropOffRate,
    leadsPerMonth,
    marketingSpend,
    monthlyRevenue,
    productivityWasteRate,
    responseDelayPenaltyRate,
    salaryPerRep,
    supportCostPerTicket,
    supportTickets,
    targetChurnRate,
    teamSize,
  ]);

  const isFinalStep = stepIndex === STEP_ORDER.length - 1;

  return (
    <ToolsShell
      title="Advanced Revenue Leakage Audit"
      subtitle="MBA-level multi-step operational audit for funnel, team, retention, and cost leakage."
      kicker="DEEP PROFESSIONAL TOOL"
    >
      <section className="glass-card p-5 sm:p-6">
        <div className="flex flex-wrap gap-2">
          {STEP_ORDER.map((step, index) => (
            <button
              key={step.key}
              type="button"
              onClick={() => setStepIndex(index)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                index === stepIndex
                  ? "border-cyan-300/55 bg-cyan-500/20 text-cyan-100"
                  : "border-white/20 bg-white/5 text-white/70"
              }`}
            >
              {step.label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {stepIndex === 0 ? (
            <>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Leads per month</span>
                <input className="input" value={leadsPerMonth} onChange={(e) => setLeadsPerMonth(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Conversion rate %</span>
                <input className="input" value={conversionRate} onChange={(e) => setConversionRate(e.target.value)} inputMode="decimal" />
              </label>
              <label className="space-y-2 md:col-span-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Average deal value (INR)</span>
                <input className="input" value={dealValue} onChange={(e) => setDealValue(e.target.value)} inputMode="numeric" />
              </label>
            </>
          ) : null}

          {stepIndex === 1 ? (
            <>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Lead drop-off rate %</span>
                <input className="input" value={leadDropOffRate} onChange={(e) => setLeadDropOffRate(e.target.value)} inputMode="decimal" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Monthly marketing spend (INR)</span>
                <input className="input" value={marketingSpend} onChange={(e) => setMarketingSpend(e.target.value)} inputMode="numeric" />
              </label>
            </>
          ) : null}

          {stepIndex === 2 ? (
            <>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Sales team size</span>
                <input className="input" value={teamSize} onChange={(e) => setTeamSize(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Monthly salary per rep (INR)</span>
                <input className="input" value={salaryPerRep} onChange={(e) => setSalaryPerRep(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2 md:col-span-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Productivity waste %</span>
                <input className="input" value={productivityWasteRate} onChange={(e) => setProductivityWasteRate(e.target.value)} inputMode="decimal" />
              </label>
            </>
          ) : null}

          {stepIndex === 3 ? (
            <>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Monthly revenue (INR)</span>
                <input className="input" value={monthlyRevenue} onChange={(e) => setMonthlyRevenue(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Current churn rate %</span>
                <input className="input" value={churnRate} onChange={(e) => setChurnRate(e.target.value)} inputMode="decimal" />
              </label>
              <label className="space-y-2 md:col-span-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Target churn rate %</span>
                <input className="input" value={targetChurnRate} onChange={(e) => setTargetChurnRate(e.target.value)} inputMode="decimal" />
              </label>
            </>
          ) : null}

          {stepIndex === 4 ? (
            <>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Support tickets per month</span>
                <input className="input" value={supportTickets} onChange={(e) => setSupportTickets(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Support cost per ticket (INR)</span>
                <input className="input" value={supportCostPerTicket} onChange={(e) => setSupportCostPerTicket(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2 md:col-span-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Response delay penalty %</span>
                <input className="input" value={responseDelayPenaltyRate} onChange={(e) => setResponseDelayPenaltyRate(e.target.value)} inputMode="decimal" />
              </label>
            </>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            className={`btn-ghost px-4 py-2 text-sm font-semibold ${stepIndex === 0 ? "opacity-50" : ""}`}
          >
            Previous
          </button>
          <button
            type="button"
            disabled={isFinalStep}
            onClick={() => setStepIndex((prev) => Math.min(STEP_ORDER.length - 1, prev + 1))}
            className={`btn-brand px-4 py-2 text-sm font-semibold ${isFinalStep ? "opacity-50" : ""}`}
          >
            Next
          </button>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-rose-300/30 bg-gradient-to-br from-[#4c1219]/90 via-[#6a2b12]/88 to-[#2b1212]/92 p-6 shadow-[0_20px_56px_rgba(42,8,8,0.58)]">
        <p className="text-xs font-semibold tracking-[0.14em] text-rose-100/90">TOTAL ESTIMATED MONTHLY LEAKAGE</p>
        <p className="mt-3 font-[var(--font-space-grotesk)] text-4xl font-bold text-white sm:text-5xl">
          {asCurrency(result.totalMonthlyLeakage)}
        </p>
        <p className="mt-1 text-sm text-rose-100/85">Annual Leakage: {asCurrency(result.totalAnnualLeakage)}</p>
        <p className="mt-1 text-sm text-rose-100/85">
          Operational Risk Score: {asNumber(result.riskScore, 0)} / 100 ({asPercent(result.riskScore, 0)})
        </p>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <article className="glass-card-soft rounded-xl p-4">
          <p className="text-xs text-white/65">Lead drop-off loss</p>
          <p className="mt-1 text-xl font-semibold">{asCurrency(result.leadDropOffLoss)}</p>
        </article>
        <article className="glass-card-soft rounded-xl p-4">
          <p className="text-xs text-white/65">Conversion inefficiency</p>
          <p className="mt-1 text-xl font-semibold">{asCurrency(result.conversionInefficiency)}</p>
        </article>
        <article className="glass-card-soft rounded-xl p-4">
          <p className="text-xs text-white/65">Salary inefficiency</p>
          <p className="mt-1 text-xl font-semibold">{asCurrency(result.salaryInefficiency)}</p>
        </article>
        <article className="glass-card-soft rounded-xl p-4">
          <p className="text-xs text-white/65">Retention decay impact</p>
          <p className="mt-1 text-xl font-semibold">{asCurrency(result.retentionDecayImpact)}</p>
        </article>
        <article className="glass-card-soft rounded-xl p-4">
          <p className="text-xs text-white/65">Support delay impact</p>
          <p className="mt-1 text-xl font-semibold">{asCurrency(result.costRiskImpact)}</p>
        </article>
        <article className="glass-card-soft rounded-xl p-4">
          <p className="text-xs text-white/65">Marketing inefficiency</p>
          <p className="mt-1 text-xl font-semibold">{asCurrency(result.marketingInefficiency)}</p>
        </article>
      </section>

      <section className="mt-6 rounded-xl border border-cyan-300/25 bg-cyan-500/10 p-5">
        <h3 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Discuss AI Workforce Strategy</h3>
        <p className="mt-2 text-sm text-white/80">
          Convert this leakage model into a role-based AI execution plan for Sales, HR, and Support workflows.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20completed%20the%20Advanced%20Revenue%20Leakage%20Audit%20and%20need%20a%20custom%20strategy."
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

