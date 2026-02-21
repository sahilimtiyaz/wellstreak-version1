"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

const QUESTIONS = [
  { key: "responseDelay", label: "We lose leads due to delayed response." },
  { key: "supportBacklog", label: "Support backlog affects customer retention." },
  { key: "hiringSpeed", label: "Hiring operations are slower than target." },
  { key: "manualFollowUp", label: "Sales follow-up is mostly manual." },
  { key: "channelFragment", label: "Team uses disconnected communication channels." },
  { key: "kpiVisibility", label: "We lack clear KPI visibility across conversations." },
] as const;

export default function AiReadinessAuditPage() {
  const [answers, setAnswers] = useState<Record<string, number>>(
    Object.fromEntries(QUESTIONS.map((question) => [question.key, 3])),
  );

  const score = useMemo(() => {
    const total = QUESTIONS.reduce((sum, question) => sum + (answers[question.key] ?? 0), 0);
    return Math.round((total / (QUESTIONS.length * 5)) * 100);
  }, [answers]);

  const readiness = score >= 75 ? "High readiness" : score >= 50 ? "Moderate readiness" : "Build readiness";

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <h1 className="font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">Free AI Readiness Audit</h1>
          <p className="mt-4 muted">
            Score your operational readiness for deploying AI employees across sales, support, and HR workflows.
          </p>

          <div className="mt-6 space-y-4">
            {QUESTIONS.map((question) => (
              <label key={question.key} className="block rounded-lg border border-white/15 bg-white/5 p-3">
                <p className="text-sm">{question.label}</p>
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={1}
                  value={answers[question.key] ?? 3}
                  onChange={(event) =>
                    setAnswers((current) => ({
                      ...current,
                      [question.key]: Number(event.target.value),
                    }))
                  }
                  className="mt-3 w-full"
                />
              </label>
            ))}
          </div>

          <div className="mt-6 rounded-lg border border-cyan-300/30 bg-cyan-500/10 p-4">
            <p className="text-xs text-cyan-100/80">Readiness Score</p>
            <p className="mt-1 text-3xl font-semibold text-cyan-100">{score}%</p>
            <p className="mt-2 text-sm text-cyan-100/85">{readiness}</p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
              Start 7-Day Free Trial
            </Link>
            <Link href="/demo" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Request AI Workforce Demo
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

