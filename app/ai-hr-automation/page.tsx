import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

export const metadata: Metadata = {
  title: "AI HR Automation | Well Streak AI",
  description:
    "Automate candidate screening, interview sloting, and onboarding checklists with AI HR employees built for high-volume hiring operations.",
  alternates: {
    canonical: "https://wellstreakai.com/ai-hr-automation",
  },
};

export default function AiHrAutomationPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <h1 className="font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">AI HR Automation</h1>
          <p className="mt-4 muted">
            Reduce hiring cycle time with role-based AI screening, weighted candidate scoring, and policy-safe interview automation.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
              Start Free Trial
            </Link>
            <Link href="/demo" className="btn-ghost px-4 py-2 text-sm font-semibold">
              See Demo
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

