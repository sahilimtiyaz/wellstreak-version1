import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { PublicShareBar } from "@/app/components/public-share-bar";
import { buildUseCaseLinks, getCustomerStory } from "@/lib/growth-distribution";

const BASE_URL = "https://wellstreakai.com";

type UseCasePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(props: UseCasePageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const story = getCustomerStory(slug);

  if (!story) {
    return {};
  }

  const url = `${BASE_URL}/use-cases/${story.slug}`;

  return {
    title: `${story.companyName} Use Case | Well Streak AI`,
    description: story.summary,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: `${story.companyName} Use Case | Well Streak AI`,
      description: story.summary,
      url,
      type: "article",
    },
  };
}

export default async function UseCasePage(props: UseCasePageProps) {
  const { slug } = await props.params;
  const story = getCustomerStory(slug);

  if (!story) {
    notFound();
  }

  const shareUrl = `${BASE_URL}/use-cases/${story.slug}`;
  const relatedLinks = buildUseCaseLinks(story);

  return (
    <PublicPageShell title={story.companyName} subtitle={story.headline} kicker="PUBLIC USE CASE">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-4">
          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Challenge</h2>
            <p className="mt-3 text-sm text-white/80">{story.challenge}</p>
          </article>

          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Outcome</h2>
            <p className="mt-3 text-sm text-white/80">{story.outcome}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {story.metrics.map((metric) => (
                <div key={metric.label} className="rounded-2xl border border-white/10 bg-[#0c1529] p-4">
                  <p className="text-[11px] font-semibold tracking-[0.12em] text-cyan-200">{metric.label.toUpperCase()}</p>
                  <p className="mt-2 text-sm text-white/80">{metric.value}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">AI employees and channels</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {story.employees.map((employee) => (
                <span key={employee} className="rounded-full border border-cyan-300/25 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-100">
                  {employee}
                </span>
              ))}
              {story.channels.map((channel) => (
                <span key={channel} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/75">
                  {channel}
                </span>
              ))}
            </div>
            <blockquote className="mt-4 rounded-2xl border border-white/10 bg-[#0c1529] p-4 text-sm text-white/80">
              "{story.quote}"
            </blockquote>
          </article>

          <PublicShareBar title={story.companyName} url={shareUrl} text={story.summary} />
        </section>

        <aside className="space-y-4">
          <section className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Related pages</h2>
            <div className="mt-3 flex flex-col gap-2">
              {relatedLinks.map((href) => (
                <Link key={href} href={href} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2 text-sm text-white/80 transition hover:border-cyan-300/35 hover:text-white">
                  {href}
                </Link>
              ))}
            </div>
          </section>

          <section className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Deploy a similar workflow</h2>
            <p className="mt-2 text-sm text-white/75">
              Start a workspace and build the same kind of AI workforce structure for your sales, support, or booking flow.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
                Start Free Trial
              </Link>
              <Link href="/automation-templates" className="btn-ghost px-4 py-2 text-sm font-semibold">
                Browse Templates
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </PublicPageShell>
  );
}
