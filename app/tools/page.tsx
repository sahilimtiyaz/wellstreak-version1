import type { Metadata } from "next";
import Link from "next/link";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { getSeoToolPages } from "@/lib/seo-expansion";

const FAST_TOOLS = [
  {
    href: "/tools/fast/revenue-leakage-mini",
    title: "Revenue Leakage Mini Calculator",
    description: "Quickly estimate monthly and annual upside from a basic conversion lift scenario.",
  },
  {
    href: "/tools/fast/conversion-lift",
    title: "Conversion Lift Calculator",
    description: "Model the exact revenue delta when conversion improves from current to target percentage.",
  },
  {
    href: "/tools/fast/payroll-efficiency",
    title: "Payroll Burn Estimator",
    description: "Measure sales payroll load against generated revenue and identify efficiency pressure.",
  },
  {
    href: "/tools/fast/response-impact",
    title: "Response Time Revenue Impact",
    description: "Quantify revenue risk or lift based on your average first-response speed.",
  },
  {
    href: "/tools/fast/ai-cost-comparison",
    title: "AI vs Human Cost Snapshot",
    description: "Estimate potential operational cost optimization from partial automation coverage.",
  },
];

const DEEP_TOOLS = [
  {
    href: "/tools/deep/advanced-revenue-audit",
    title: "Advanced Revenue Leakage Audit",
    description: "Multi-step operational leakage model with risk scoring across funnel, team, retention, and cost.",
  },
  {
    href: "/tools/deep/operational-maturity",
    title: "Operational Maturity Assessment",
    description: "Score sales, follow-up, hiring, support, and analytics systems to benchmark execution maturity.",
  },
  {
    href: "/tools/deep/ai-readiness",
    title: "AI Readiness Diagnostic",
    description: "Assess organizational readiness and map the highest-priority AI employee roles.",
  },
  {
    href: "/tools/deep/sales-efficiency",
    title: "Sales Efficiency Index",
    description: "Evaluate CAC, LTV, payback, and per-employee productivity for strategic sales planning.",
  },
];

export const metadata: Metadata = {
  title: "AI Operations Intelligence Tools | Well Streak AI",
  description:
    "Explore fast calculators, deep diagnostics, and free AI generators for revenue leakage, AI readiness, and sales efficiency.",
  alternates: {
    canonical: "/tools",
  },
  openGraph: {
    title: "AI Operations Intelligence Tools",
    description:
      "Structured diagnostics for growth-stage businesses: fast tools, deep audits, and free AI generators.",
    url: "https://wellstreakai.com/tools",
    type: "website",
  },
};

export default function ToolsHubPage() {
  const generatorTools = getSeoToolPages();

  return (
    <ToolsShell title="AI Operations Intelligence Tools" subtitle="Structured diagnostics for growth-stage businesses.">
      <section id="fast" className="glass-card p-6 sm:p-7">
        <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">FAST SIMPLE TOOLS</p>
        <h2 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">Fast Simple Tools</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {FAST_TOOLS.map((tool) => (
            <article key={tool.href} className="glass-card-soft rounded-xl p-4">
              <h3 className="font-[var(--font-space-grotesk)] text-xl font-semibold">{tool.title}</h3>
              <p className="mt-2 text-sm muted">{tool.description}</p>
              <Link href={tool.href} className="btn-ghost mt-4 inline-flex px-3 py-2 text-xs font-semibold">
                Open Tool
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section id="deep" className="mt-6 glass-card p-6 sm:p-7">
        <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">DEEP PROFESSIONAL TOOLS</p>
        <h2 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">Deep Professional Tools</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {DEEP_TOOLS.map((tool) => (
            <article key={tool.href} className="glass-card-soft rounded-xl p-4">
              <h3 className="font-[var(--font-space-grotesk)] text-xl font-semibold">{tool.title}</h3>
              <p className="mt-2 text-sm muted">{tool.description}</p>
              <Link href={tool.href} className="btn-ghost mt-4 inline-flex px-3 py-2 text-xs font-semibold">
                Open Tool
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-6 glass-card p-6 sm:p-7">
        <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">FREE AI GENERATOR TOOLS</p>
        <h2 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">AI Generator Tools</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {generatorTools.map((tool) => (
            <article key={tool.slug} className="glass-card-soft rounded-xl p-4">
              <h3 className="font-[var(--font-space-grotesk)] text-xl font-semibold">{tool.title}</h3>
              <p className="mt-2 text-sm muted">{tool.description}</p>
              <Link href={`/tools/generators/${tool.slug}`} className="btn-ghost mt-4 inline-flex px-3 py-2 text-xs font-semibold">
                Open Tool
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-6 rounded-xl border border-cyan-300/25 bg-cyan-500/10 p-5">
        <h3 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Need deeper operational intelligence?</h3>
        <p className="mt-2 text-sm text-white/80">
          Run the full AI Revenue Leakage Audit or discuss a custom implementation plan with the WellStreak AI team.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/#ai-revenue-leakage-audit" className="btn-brand px-4 py-2 text-sm font-semibold">
            Run Advanced Revenue Audit
          </Link>
          <a
            href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20want%20a%20custom%20AI%20workforce%20plan."
            target="_blank"
            rel="noreferrer"
            className="btn-ghost px-4 py-2 text-sm font-semibold"
          >
            Chat on WhatsApp
          </a>
          <Link href="/automation-templates" className="btn-ghost px-4 py-2 text-sm font-semibold">
            Browse Automation Templates
          </Link>
          <Link href="/embed-ai-employee-widget" className="btn-ghost px-4 py-2 text-sm font-semibold">
            Embed AI Widget
          </Link>
        </div>
      </section>
    </ToolsShell>
  );
}
