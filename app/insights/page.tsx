import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { getPublicInsights } from "@/lib/growth-distribution";

export const metadata: Metadata = {
  title: "Insights | Well Streak AI",
  description:
    "Anonymized public insights pages built around recurring customer questions, objections, and workflow patterns.",
  alternates: {
    canonical: "https://wellstreakai.com/insights",
  },
};

export default function InsightsPage() {
  const insights = getPublicInsights();

  return (
    <PublicPageShell
      title="AI Operations Insights"
      subtitle="An index of public insight pages generated from recurring workflow themes, messaging patterns, and operational friction points."
      kicker="ANONYMIZED PUBLIC INSIGHTS"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {insights.map((insight) => (
          <article key={insight.slug} className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">{insight.title}</h2>
            <p className="mt-3 text-sm text-white/75">{insight.summary}</p>
            <ul className="mt-4 space-y-2 text-sm text-white/70">
              {insight.bulletInsights.slice(0, 3).map((line) => (
                <li key={line} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
                  {line}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex gap-2">
              <Link href={`/insights/${insight.slug}`} className="btn-brand px-4 py-2 text-sm font-semibold">
                Read Insight
              </Link>
              <Link href="/blog" className="btn-ghost px-4 py-2 text-sm font-semibold">
                Open Blog
              </Link>
            </div>
          </article>
        ))}
      </div>
    </PublicPageShell>
  );
}
