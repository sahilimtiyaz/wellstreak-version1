import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { getCustomerStories } from "@/lib/growth-distribution";

export const metadata: Metadata = {
  title: "Customers | Well Streak AI",
  description:
    "See how businesses use Well Streak AI to automate lead response, support handling, booking, and follow-up workflows.",
  alternates: {
    canonical: "https://wellstreakai.com/customers",
  },
};

export default function CustomersPage() {
  const stories = getCustomerStories();

  return (
    <PublicPageShell
      title="Customer Showcase"
      subtitle="Public proof pages showing how businesses use AI employees and automation workflows in real operating environments."
      kicker="CUSTOMER SHOWCASE"
    >
      <div className="grid gap-4 md:grid-cols-2">
        {stories.map((story) => (
          <article key={story.slug} className="glass-card p-5">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">{story.industry.toUpperCase()}</p>
            <h2 className="mt-3 font-[var(--font-space-grotesk)] text-2xl font-semibold">{story.companyName}</h2>
            <p className="mt-2 text-sm text-white/75">{story.headline}</p>
            <p className="mt-3 text-sm text-white/70">{story.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {story.channels.map((channel) => (
                <span key={channel} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/70">
                  {channel}
                </span>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Link href={`/use-cases/${story.slug}`} className="btn-brand px-4 py-2 text-sm font-semibold">
                Read Use Case
              </Link>
              <Link href="/signup" className="btn-ghost px-4 py-2 text-sm font-semibold">
                Try Well Streak AI
              </Link>
            </div>
          </article>
        ))}
      </div>
    </PublicPageShell>
  );
}
