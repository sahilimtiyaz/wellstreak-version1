import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

export const metadata: Metadata = {
  title: "Book Demo | Well Streak AI",
  description:
    "Book a Well Streak AI demo to see AI sales, support, and HR employees working as a measurable digital workforce platform.",
  alternates: {
    canonical: "https://wellstreakai.com/demo",
  },
};

export default function DemoPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <h1 className="font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">See Well Streak AI in Action</h1>
          <p className="mt-4 muted">
            Review real workflow demos for AI lead qualification, support resolution, and HR screening automation. Evaluate speed, quality, and ROI potential.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/contact" className="btn-brand px-4 py-2 text-sm font-semibold">
              Request Demo Access
            </Link>
            <Link href="/signup" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Start Free Trial
            </Link>
            <Link href="/ai-employee-demo" className="btn-ghost px-4 py-2 text-sm font-semibold">
              Try Interactive Demo
            </Link>
            <Link href="/demo-transcripts" className="btn-ghost px-4 py-2 text-sm font-semibold">
              View Demo Transcripts
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
