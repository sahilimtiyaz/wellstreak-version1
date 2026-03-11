import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { getCustomerStories } from "@/lib/growth-distribution";

export const metadata: Metadata = {
  title: "Use Cases | Well Streak AI",
  description:
    "Explore practical use cases for AI lead response, support routing, appointment booking, and structured customer communication.",
  alternates: {
    canonical: "https://wellstreakai.com/use-cases",
  },
};

export default function UseCasesPage() {
  const stories = getCustomerStories();

  return (
    <PublicPageShell
      title="Business Use Cases"
      subtitle="Search-optimized proof pages built around how real businesses use AI employees and workflow automation."
      kicker="USE CASE LIBRARY"
    >
      <div className="grid gap-4 md:grid-cols-2">
        {stories.map((story) => (
          <article key={story.slug} className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">{story.headline}</h2>
            <p className="mt-3 text-sm text-white/75">{story.challenge}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {story.metrics.map((metric) => (
                <div key={metric.label} className="rounded-xl border border-white/10 bg-[#0c1529] p-3">
                  <p className="text-[11px] font-semibold tracking-[0.12em] text-cyan-200">{metric.label.toUpperCase()}</p>
                  <p className="mt-2 text-sm text-white/80">{metric.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Link href={`/use-cases/${story.slug}`} className="btn-brand px-4 py-2 text-sm font-semibold">
                Open Use Case
              </Link>
              <Link href="/customers" className="btn-ghost px-4 py-2 text-sm font-semibold">
                Browse Customers
              </Link>
            </div>
          </article>
        ))}
      </div>
    </PublicPageShell>
  );
}
