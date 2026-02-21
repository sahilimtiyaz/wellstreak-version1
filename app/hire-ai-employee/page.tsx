import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

export const metadata: Metadata = {
  title: "Hire AI Employee | Well Streak AI",
  description:
    "Hire role-based AI employees for sales, support, and HR with outcome-driven workflows and measurable productivity gains.",
  alternates: {
    canonical: "https://wellstreakai.com/hire-ai-employee",
  },
};

export default function HireAiEmployeePage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.14em] text-cyan-200">WELL STREAK AI</p>
          <h1 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">Hire AI Employee</h1>
          <p className="mt-4 muted">
            Deploy structured Sales AI, Support AI, and HR AI employees that execute measurable workflows across web and messaging channels.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
              Start 7-Day Free Trial
            </Link>
            <Link href="/demo" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Book Demo
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

