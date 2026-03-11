import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { PublicShareBar } from "@/app/components/public-share-bar";
import { buildInsightSchema, getPublicInsight } from "@/lib/growth-distribution";

const BASE_URL = "https://wellstreakai.com";

type InsightPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(props: InsightPageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const insight = getPublicInsight(slug);

  if (!insight) {
    return {};
  }

  const url = `${BASE_URL}/insights/${insight.slug}`;

  return {
    title: `${insight.title} | Well Streak AI`,
    description: insight.summary,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: `${insight.title} | Well Streak AI`,
      description: insight.summary,
      url,
      type: "article",
    },
  };
}

export default async function InsightDetailPage(props: InsightPageProps) {
  const { slug } = await props.params;
  const insight = getPublicInsight(slug);

  if (!insight) {
    notFound();
  }

  const shareUrl = `${BASE_URL}/insights/${insight.slug}`;
  const schema = buildInsightSchema(insight);

  return (
    <PublicPageShell title={insight.title} subtitle={insight.summary} kicker="PUBLIC INSIGHT PAGE">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-4">
          <article className="glass-card p-6 sm:p-7">
            <p className="text-sm text-white/80">{insight.intro}</p>
          </article>

          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">What recurring patterns show up</h2>
            <ul className="mt-4 space-y-2 text-sm text-white/80">
              {insight.bulletInsights.map((line) => (
                <li key={line} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
                  {line}
                </li>
              ))}
            </ul>
          </article>

          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Recommended actions</h2>
            <ul className="mt-4 space-y-2 text-sm text-white/80">
              {insight.recommendations.map((line) => (
                <li key={line} className="rounded-xl border border-cyan-300/20 bg-cyan-500/10 px-3 py-2">
                  {line}
                </li>
              ))}
            </ul>
          </article>

          <PublicShareBar title={insight.title} url={shareUrl} text={insight.summary} />
        </section>

        <aside className="space-y-4">
          <section className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Related pages</h2>
            <div className="mt-3 flex flex-col gap-2">
              {insight.relatedLinks.map((href) => (
                <Link key={href} href={href} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2 text-sm text-white/80 transition hover:border-cyan-300/35 hover:text-white">
                  {href}
                </Link>
              ))}
            </div>
          </section>
        </aside>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    </PublicPageShell>
  );
}
