import Link from "next/link";

export function BlogAuthoritySidebar() {
  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <section className="glass-card p-4">
        <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">AI OPERATIONS TOOLS</p>
        <h2 className="mt-2 font-[var(--font-space-grotesk)] text-xl font-bold">AI Operations Tools</h2>
        <div className="mt-3 flex flex-col gap-2 text-sm">
          <Link href="/#ai-revenue-leakage-audit" className="btn-brand px-3 py-2 text-center text-xs font-semibold">
            Revenue Leakage Calculator
          </Link>
          <Link href="/blog/building-an-ai-operations-layer" className="btn-ghost px-3 py-2 text-center text-xs font-semibold">
            AI Workforce Architecture Guide
          </Link>
          <Link href="/blog/cost-comparison-ai-vs-human-staff" className="btn-ghost px-3 py-2 text-center text-xs font-semibold">
            AI Employee Comparison Article
          </Link>
          <Link href="/free-ai-operations-checklist" className="btn-ghost px-3 py-2 text-center text-xs font-semibold">
            Free Operations Checklist
          </Link>
        </div>
      </section>
    </aside>
  );
}

