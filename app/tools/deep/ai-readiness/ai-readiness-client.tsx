"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { asNumber, clamp, toNumber } from "@/components/tools/tools-utils";

const STEPS = ["Business Profile", "Process Health", "Growth Intent"] as const;

type RoleScore = {
  role: "Sales AI" | "HR AI" | "Support AI";
  score: number;
  reason: string;
};

export function AiReadinessClient() {
  const [step, setStep] = useState(0);

  const [monthlyLeads, setMonthlyLeads] = useState("850");
  const [monthlyHiringVolume, setMonthlyHiringVolume] = useState("32");
  const [monthlySupportTickets, setMonthlySupportTickets] = useState("400");

  const [processClarity, setProcessClarity] = useState("3");
  const [dataReadiness, setDataReadiness] = useState("3");
  const [averageResponseMinutes, setAverageResponseMinutes] = useState("18");

  const [budgetReadiness, setBudgetReadiness] = useState("3");
  const [growthUrgency, setGrowthUrgency] = useState("4");
  const [teamBandwidth, setTeamBandwidth] = useState("2");

  const output = useMemo(() => {
    const leads = toNumber(monthlyLeads);
    const hiring = toNumber(monthlyHiringVolume);
    const tickets = toNumber(monthlySupportTickets);
    const clarity = clamp(toNumber(processClarity), 1, 5);
    const data = clamp(toNumber(dataReadiness), 1, 5);
    const response = toNumber(averageResponseMinutes);
    const budget = clamp(toNumber(budgetReadiness), 1, 5);
    const urgency = clamp(toNumber(growthUrgency), 1, 5);
    const bandwidth = clamp(toNumber(teamBandwidth), 1, 5);

    const salesNeed = clamp((leads / 20) + Math.max(0, response - 5) * 1.1 + urgency * 6, 0, 100);
    const hrNeed = clamp((hiring * 1.8) + (6 - clarity) * 8 + urgency * 5, 0, 100);
    const supportNeed = clamp((tickets / 8) + Math.max(0, response - 10) * 0.8 + (6 - bandwidth) * 6, 0, 100);

    const operationalReadiness = ((clarity + data + budget) / 15) * 100;
    const executionPressure = ((urgency + (6 - bandwidth)) / 10) * 100;
    const aiPriorityScore = clamp(
      salesNeed * 0.26 +
        hrNeed * 0.2 +
        supportNeed * 0.24 +
        operationalReadiness * 0.15 +
        executionPressure * 0.15,
      0,
      100,
    );

    const roleScores: RoleScore[] = [
      {
        role: "Sales AI" as const,
        score: salesNeed,
        reason: "Lead flow and response speed indicate revenue-process pressure.",
      },
      {
        role: "HR AI" as const,
        score: hrNeed,
        reason: "Hiring volume and process consistency signal screening automation opportunity.",
      },
      {
        role: "Support AI" as const,
        score: supportNeed,
        reason: "Ticket volume and team bandwidth indicate support automation priority.",
      },
    ].sort((a, b) => b.score - a.score);

    return {
      aiPriorityScore,
      operationalReadiness,
      executionPressure,
      recommendations: roleScores.slice(0, 3),
    };
  }, [
    averageResponseMinutes,
    budgetReadiness,
    dataReadiness,
    growthUrgency,
    monthlyHiringVolume,
    monthlyLeads,
    monthlySupportTickets,
    processClarity,
    teamBandwidth,
  ]);

  const isLast = step === STEPS.length - 1;

  return (
    <ToolsShell
      title="AI Readiness Diagnostic"
      subtitle="Structured readiness quiz with role recommendation logic for Sales, HR, and Support AI."
      kicker="DEEP PROFESSIONAL TOOL"
    >
      <section className="glass-card p-5 sm:p-6">
        <div className="flex flex-wrap gap-2">
          {STEPS.map((label, index) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(index)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                step === index
                  ? "border-cyan-300/55 bg-cyan-500/20 text-cyan-100"
                  : "border-white/20 bg-white/5 text-white/70"
              }`}
            >
              {index + 1}. {label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {step === 0 ? (
            <>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Monthly leads</span>
                <input className="input" value={monthlyLeads} onChange={(e) => setMonthlyLeads(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Monthly hiring volume</span>
                <input className="input" value={monthlyHiringVolume} onChange={(e) => setMonthlyHiringVolume(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2 md:col-span-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Monthly support tickets</span>
                <input className="input" value={monthlySupportTickets} onChange={(e) => setMonthlySupportTickets(e.target.value)} inputMode="numeric" />
              </label>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Process clarity (1-5)</span>
                <input className="input" value={processClarity} onChange={(e) => setProcessClarity(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Data readiness (1-5)</span>
                <input className="input" value={dataReadiness} onChange={(e) => setDataReadiness(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2 md:col-span-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Average response time (minutes)</span>
                <input className="input" value={averageResponseMinutes} onChange={(e) => setAverageResponseMinutes(e.target.value)} inputMode="decimal" />
              </label>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Budget readiness (1-5)</span>
                <input className="input" value={budgetReadiness} onChange={(e) => setBudgetReadiness(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Growth urgency (1-5)</span>
                <input className="input" value={growthUrgency} onChange={(e) => setGrowthUrgency(e.target.value)} inputMode="numeric" />
              </label>
              <label className="space-y-2 md:col-span-2">
                <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Team bandwidth (1-5)</span>
                <input className="input" value={teamBandwidth} onChange={(e) => setTeamBandwidth(e.target.value)} inputMode="numeric" />
              </label>
            </>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((prev) => Math.max(0, prev - 1))}
            className={`btn-ghost px-4 py-2 text-sm font-semibold ${step === 0 ? "opacity-50" : ""}`}
          >
            Previous
          </button>
          <button
            type="button"
            disabled={isLast}
            onClick={() => setStep((prev) => Math.min(STEPS.length - 1, prev + 1))}
            className={`btn-brand px-4 py-2 text-sm font-semibold ${isLast ? "opacity-50" : ""}`}
          >
            Next
          </button>
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <article className="glass-card p-5">
          <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">AI PRIORITY SCORE</p>
          <p className="mt-2 text-4xl font-bold">{asNumber(output.aiPriorityScore, 0)} / 100</p>
          <p className="mt-2 text-sm text-white/75">
            Operational readiness: {asNumber(output.operationalReadiness, 0)} | Execution pressure: {asNumber(output.executionPressure, 0)}
          </p>
        </article>

        <article className="glass-card p-5">
          <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">RECOMMENDED AI ROLES</p>
          <div className="mt-3 space-y-2">
            {output.recommendations.map((item, index) => (
              <div key={item.role} className="rounded-lg border border-white/10 bg-white/5 p-3">
                <p className="text-sm font-semibold text-cyan-100">
                  {index + 1}. {item.role} ({asNumber(item.score, 0)}/100)
                </p>
                <p className="mt-1 text-xs text-white/70">{item.reason}</p>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="mt-6 rounded-xl border border-cyan-300/25 bg-cyan-500/10 p-5">
        <h3 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Get Custom AI Workforce Plan</h3>
        <p className="mt-2 text-sm text-white/80">
          Translate this readiness snapshot into a phased deployment roadmap with role priorities.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20completed%20the%20AI%20Readiness%20Diagnostic%20and%20want%20a%20custom%20plan."
            target="_blank"
            rel="noreferrer"
            className="btn-brand px-4 py-2 text-sm font-semibold"
          >
            Get Custom AI Workforce Plan
          </a>
          <Link href="/#ai-revenue-leakage-audit" className="btn-ghost px-4 py-2 text-sm font-semibold">
            Run Main Calculator
          </Link>
          <Link href="/tools/deep/sales-efficiency" className="btn-ghost px-4 py-2 text-sm font-semibold">
            Open Sales Efficiency Index
          </Link>
        </div>
      </section>
    </ToolsShell>
  );
}
