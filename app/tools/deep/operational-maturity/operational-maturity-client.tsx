"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { asNumber, clamp } from "@/components/tools/tools-utils";

type MaturitySection = {
  key: "sales" | "followup" | "hiring" | "support" | "analytics";
  label: string;
  weight: number;
  questions: Array<{ id: string; prompt: string }>;
};

const SECTIONS: MaturitySection[] = [
  {
    key: "sales",
    label: "Sales System",
    weight: 25,
    questions: [
      { id: "sales_qualification", prompt: "Lead qualification criteria are documented and consistently applied." },
      { id: "sales_pipeline", prompt: "Pipeline stage definitions are clear and measurable." },
      { id: "sales_sla", prompt: "First-response SLA is monitored and enforced." },
    ],
  },
  {
    key: "followup",
    label: "Follow-up System",
    weight: 20,
    questions: [
      { id: "followup_sequence", prompt: "Follow-up sequence timing is standardized." },
      { id: "followup_owner", prompt: "Every lead has clear ownership for next action." },
      { id: "followup_recovery", prompt: "Lost-lead reactivation workflows exist and run consistently." },
    ],
  },
  {
    key: "hiring",
    label: "Hiring System",
    weight: 20,
    questions: [
      { id: "hiring_screen", prompt: "Candidate screening follows a defined scoring rubric." },
      { id: "hiring_scheduling", prompt: "Interview scheduling is systemized with low friction." },
      { id: "hiring_onboarding", prompt: "Onboarding steps are standardized and completion-tracked." },
    ],
  },
  {
    key: "support",
    label: "Support System",
    weight: 20,
    questions: [
      { id: "support_triage", prompt: "Ticket triage rules are structured by priority and category." },
      { id: "support_escalation", prompt: "Escalation policy is clear and response ownership is explicit." },
      { id: "support_resolution", prompt: "Resolution quality is monitored via measurable outcomes." },
    ],
  },
  {
    key: "analytics",
    label: "Analytics Tracking",
    weight: 15,
    questions: [
      { id: "analytics_kpi", prompt: "Core KPIs are tracked weekly and linked to decisions." },
      { id: "analytics_visibility", prompt: "Leadership has real-time visibility into performance metrics." },
      { id: "analytics_iteration", prompt: "Operational feedback is used to improve workflows regularly." },
    ],
  },
];

function maturityLabel(score: number) {
  if (score < 30) return "Chaotic";
  if (score < 50) return "Developing";
  if (score < 70) return "Structured";
  if (score < 85) return "Optimized";
  return "AI-Ready";
}

function RadarChart({
  values,
}: {
  values: Array<{ label: string; value: number }>;
}) {
  const center = 110;
  const radius = 80;
  const axisCount = values.length;
  const points = values.map((item, index) => {
    const angle = (Math.PI * 2 * index) / axisCount - Math.PI / 2;
    const scaled = clamp(item.value, 0, 1) * radius;
    const x = center + Math.cos(angle) * scaled;
    const y = center + Math.sin(angle) * scaled;
    return `${x},${y}`;
  });

  const axisLines = values.map((item, index) => {
    const angle = (Math.PI * 2 * index) / axisCount - Math.PI / 2;
    const x = center + Math.cos(angle) * radius;
    const y = center + Math.sin(angle) * radius;
    return {
      key: item.label,
      x,
      y,
      lx: center + Math.cos(angle) * (radius + 18),
      ly: center + Math.sin(angle) * (radius + 18),
    };
  });

  return (
    <svg viewBox="0 0 220 220" className="h-64 w-64 max-w-full">
      {[0.2, 0.4, 0.6, 0.8, 1].map((ratio) => (
        <circle
          key={ratio}
          cx={center}
          cy={center}
          r={radius * ratio}
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="1"
        />
      ))}
      {axisLines.map((axis) => (
        <line key={axis.key} x1={center} y1={center} x2={axis.x} y2={axis.y} stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
      ))}
      <polygon points={points.join(" ")} fill="rgba(56,189,248,0.28)" stroke="rgba(56,189,248,0.92)" strokeWidth="2" />
      {axisLines.map((axis) => (
        <text
          key={`${axis.key}-label`}
          x={axis.lx}
          y={axis.ly}
          textAnchor="middle"
          fontSize="9"
          fill="rgba(255,255,255,0.74)"
        >
          {axis.key}
        </text>
      ))}
    </svg>
  );
}

export function OperationalMaturityClient() {
  const [stepIndex, setStepIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, number>>(
    Object.fromEntries(SECTIONS.flatMap((section) => section.questions.map((q) => [q.id, 3]))),
  );

  const currentSection = SECTIONS[stepIndex];
  const isLast = stepIndex === SECTIONS.length - 1;

  const assessment = useMemo(() => {
    const sectionScores = SECTIONS.map((section) => {
      const avgRaw =
        section.questions.reduce((sum, question) => sum + (ratings[question.id] ?? 0), 0) / section.questions.length;
      const normalized = avgRaw / 5;
      return {
        key: section.key,
        label: section.label,
        avgRaw,
        normalized,
        weighted: normalized * section.weight,
      };
    });

    const totalScore = sectionScores.reduce((sum, item) => sum + item.weighted, 0);
    return {
      totalScore,
      maturity: maturityLabel(totalScore),
      sectionScores,
    };
  }, [ratings]);

  return (
    <ToolsShell
      title="Operational Maturity Assessment"
      subtitle="Score your systems across sales, follow-up, hiring, support, and analytics."
      kicker="DEEP PROFESSIONAL TOOL"
    >
      <section className="glass-card p-5 sm:p-6">
        <div className="flex flex-wrap gap-2">
          {SECTIONS.map((section, index) => (
            <button
              key={section.key}
              type="button"
              onClick={() => setStepIndex(index)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                stepIndex === index
                  ? "border-cyan-300/55 bg-cyan-500/20 text-cyan-100"
                  : "border-white/20 bg-white/5 text-white/70"
              }`}
            >
              {section.label}
            </button>
          ))}
        </div>

        <h2 className="mt-5 font-[var(--font-space-grotesk)] text-2xl font-bold">{currentSection.label}</h2>
        <p className="mt-1 text-sm text-white/70">Rate each statement from 1 (low maturity) to 5 (high maturity).</p>

        <div className="mt-5 space-y-4">
          {currentSection.questions.map((question) => (
            <label key={question.id} className="block rounded-xl border border-white/15 bg-white/5 p-3">
              <p className="text-sm text-white/85">{question.prompt}</p>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={ratings[question.id] ?? 3}
                onChange={(e) =>
                  setRatings((prev) => ({
                    ...prev,
                    [question.id]: Number.parseInt(e.target.value, 10),
                  }))
                }
                className="mt-3 w-full accent-cyan-300"
              />
              <p className="mt-1 text-xs text-cyan-100">Score: {ratings[question.id] ?? 3} / 5</p>
            </label>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
            disabled={stepIndex === 0}
            className={`btn-ghost px-4 py-2 text-sm font-semibold ${stepIndex === 0 ? "opacity-50" : ""}`}
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setStepIndex((prev) => Math.min(SECTIONS.length - 1, prev + 1))}
            disabled={isLast}
            className={`btn-brand px-4 py-2 text-sm font-semibold ${isLast ? "opacity-50" : ""}`}
          >
            Next
          </button>
        </div>
      </section>

      <section className="mt-6 grid gap-5 lg:grid-cols-2">
        <article className="glass-card p-5">
          <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">MATURITY OUTPUT</p>
          <p className="mt-2 text-4xl font-bold">{asNumber(assessment.totalScore, 0)} / 100</p>
          <p className="mt-1 text-lg text-cyan-100">{assessment.maturity}</p>
          <div className="mt-4 grid gap-2">
            {assessment.sectionScores.map((item) => (
              <div key={item.key} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm">
                <span className="text-white/80">{item.label}: </span>
                <span className="font-semibold text-cyan-100">{asNumber(item.avgRaw, 1)} / 5</span>
              </div>
            ))}
          </div>
        </article>

        <article className="glass-card flex items-center justify-center p-5">
          <RadarChart values={assessment.sectionScores.map((item) => ({ label: item.label.split(" ")[0] ?? item.label, value: item.normalized }))} />
        </article>
      </section>

      <section className="mt-6 rounded-xl border border-cyan-300/25 bg-cyan-500/10 p-5">
        <h3 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Get Custom AI Workforce Plan</h3>
        <p className="mt-2 text-sm text-white/80">
          Convert this maturity snapshot into a practical implementation roadmap across Sales, HR, and Support.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a
            href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20completed%20the%20Operational%20Maturity%20Assessment%20and%20want%20a%20custom%20AI%20plan."
            target="_blank"
            rel="noreferrer"
            className="btn-brand px-4 py-2 text-sm font-semibold"
          >
            Get Custom AI Workforce Plan
          </a>
          <Link href="/#ai-revenue-leakage-audit" className="btn-ghost px-4 py-2 text-sm font-semibold">
            Run Main Calculator
          </Link>
          <Link href="/tools/deep/ai-readiness" className="btn-ghost px-4 py-2 text-sm font-semibold">
            Open AI Readiness Diagnostic
          </Link>
        </div>
      </section>
    </ToolsShell>
  );
}
