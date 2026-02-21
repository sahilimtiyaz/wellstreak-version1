import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";
import { getBlogPerformanceSnapshot } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog SEO Performance Dashboard | Well Streak AI",
  description:
    "Track article coverage, cluster authority growth, SEO quality, and organic content expansion for Well Streak AI.",
};

export default function BlogPerformancePage() {
  const snapshot = getBlogPerformanceSnapshot();

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">SEO CONTROL CENTER</p>
          <h1 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">
            Organic Growth Performance Dashboard
          </h1>
          <p className="mt-3 max-w-3xl muted">
            This dashboard shows current cluster authority depth, SEO quality distribution, and refresh priorities for the Well Streak AI content engine.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/15 bg-white/5 p-4">
              <p className="text-xs text-white/70">Indexed Articles</p>
              <p className="mt-2 text-2xl font-semibold">{snapshot.totalArticles.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 p-4">
              <p className="text-xs text-white/70">Estimated Monthly Visits</p>
              <p className="mt-2 text-2xl font-semibold">{snapshot.estimatedMonthlyOrganicVisits.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-white/15 bg-white/5 p-4">
              <p className="text-xs text-white/70">Refresh Queue</p>
              <p className="mt-2 text-2xl font-semibold">{snapshot.refreshQueue.length}</p>
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Cluster Authority</h2>
            <div className="mt-4 space-y-3">
              {snapshot.clusterPerformance.map((cluster) => (
                <div key={cluster.clusterGroup} className="rounded-lg border border-white/15 bg-white/5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{cluster.label}</p>
                    <span className="text-xs uppercase text-cyan-200">{cluster.priority}</span>
                  </div>
                  <p className="mt-1 text-xs text-white/70">
                    {cluster.articleCount} articles | Avg SEO {cluster.avgSeoScore} | Traffic Index {cluster.estimatedTrafficIndex}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Top Ranking Candidates</h2>
            <div className="mt-4 space-y-2">
              {snapshot.topPages.map((post) => (
                <Link
                  key={post.slug}
                  href={`/blog/${post.slug}`}
                  className="block rounded-lg border border-white/15 bg-white/5 p-3 hover:border-cyan-300/40"
                >
                  <p className="text-sm font-semibold">{post.title}</p>
                  <p className="mt-1 text-xs text-white/70">
                    SEO {post.seoScore} | {post.keywordLevel.replace("_", " ")}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="mt-6 glass-card p-5">
          <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Priority Refresh Queue</h2>
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {snapshot.refreshQueue.map((item) => (
              <Link
                key={item.slug}
                href={`/blog/${item.slug}`}
                className="rounded-lg border border-white/15 bg-white/5 p-3 hover:border-cyan-300/40"
              >
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="mt-1 text-xs text-white/70">{item.reason}</p>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

