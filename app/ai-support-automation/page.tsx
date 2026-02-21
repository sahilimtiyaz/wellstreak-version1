import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

export const metadata: Metadata = {
  title: "AI Support Automation | Well Streak AI",
  description:
    "Scale customer support with AI issue classification, priority routing, and retention-focused resolution workflows across channels.",
  alternates: {
    canonical: "https://wellstreakai.com/ai-support-automation",
  },
};

export default function AiSupportAutomationPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <h1 className="font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">AI Support Automation</h1>
          <p className="mt-4 muted">
            Deliver faster resolutions and lower churn with AI support employees built for classification, escalation, and lifecycle tracking.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
              Start Free Trial
            </Link>
            <Link href="/pricing" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Compare Plans
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

