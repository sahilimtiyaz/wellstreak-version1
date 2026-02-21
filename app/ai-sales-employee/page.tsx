import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

export const metadata: Metadata = {
  title: "AI Sales Employee | Well Streak AI",
  description:
    "Launch AI sales employees for lead qualification, follow-up orchestration, and revenue acceleration with structured KPI tracking.",
  alternates: {
    canonical: "https://wellstreakai.com/ai-sales-employee",
  },
};

export default function AiSalesEmployeePage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <h1 className="font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">AI Sales Employee</h1>
          <p className="mt-4 muted">
            Convert demand faster using AI lead scoring, objection handling logic, and automated follow-up sequences that map to deal velocity KPIs.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
              Start Free Trial
            </Link>
            <Link href="/pricing" className="btn-ghost px-4 py-2 text-sm font-semibold">
              View Pricing
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

