"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";

function Confetti() {
  const pieces = Array.from({ length: 32 }).map((_, index) => ({
    id: index,
    left: `${(index * 13) % 100}%`,
    delay: `${(index % 7) * 0.15}s`,
    duration: `${2.6 + (index % 5) * 0.25}s`,
  }));

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className="confetti-piece"
          style={{
            left: piece.left,
            animationDelay: piece.delay,
            animationDuration: piece.duration,
          }}
        />
      ))}
    </div>
  );
}

function HireSuccessContent() {
  const params = useSearchParams();
  const agentId = params.get("id") ?? "";
  const agentName = params.get("name") ?? "Alex";

  return (
    <DashboardShell
      title="AI Employee Activated"
      description="Your new AI employee is now deployed with default prompt templates and routing controls."
    >
      <section className="relative glass-card mx-auto max-w-3xl overflow-hidden p-8 text-center sm:p-12">
        <Confetti />
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-cyan-300/45 bg-cyan-500/15 shadow-[0_0_40px_rgba(79,209,255,0.35)]">
          <svg className="h-10 w-10 text-cyan-200" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <h2 className="mt-5 font-[var(--font-space-grotesk)] text-3xl font-bold">Congratulations!</h2>
        <p className="mt-3 text-base muted">
          Your AI Employee <span className="font-semibold text-white">{agentName}</span> is now active.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={agentId ? `/dashboard/agents/${agentId}/train` : "/dashboard"} className="btn-brand px-5 py-3 text-sm font-semibold">
            Train Employee Now
          </Link>
          <Link href="/dashboard" className="btn-ghost px-5 py-3 text-sm font-semibold">
            Back to Dashboard
          </Link>
        </div>
      </section>
    </DashboardShell>
  );
}

export default function HireSuccessPage() {
  return (
    <Suspense
      fallback={
        <DashboardShell
          title="AI Employee Activated"
          description="Finalizing employee activation details."
        >
          <section className="glass-card mx-auto max-w-3xl p-8 text-center sm:p-12">
            <div className="mx-auto h-10 w-40 animate-pulse rounded-lg bg-white/10" />
          </section>
        </DashboardShell>
      }
    >
      <HireSuccessContent />
    </Suspense>
  );
}


