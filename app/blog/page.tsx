import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";
import { BLOG_CLUSTER_GROUPS, getAllBlogPosts, getClusterCoverage } from "@/lib/blog";

type BlogIndexPageProps = {
  searchParams: Promise<{ page?: string; cluster?: string; level?: string; q?: string }>;
};

const POSTS_PER_PAGE = 24;

export const metadata: Metadata = {
  title: "Well Streak Blog | AI Workforce and Business Automation",
  description:
    "Actionable insights on AI workforce systems, SMB automation, lead conversion, and enterprise-ready AI employee deployment.",
  alternates: {
    canonical: "/blog",
  },
  openGraph: {
    title: "Well Streak Blog",
    description:
      "Actionable insights on AI workforce systems, SMB automation, lead conversion, and enterprise-ready AI employee deployment.",
    type: "website",
    url: "https://wellstreakai.com/blog",
  },
};

export default async function BlogIndexPage(props: BlogIndexPageProps) {
  const allPosts = getAllBlogPosts();
  const coverage = getClusterCoverage();
  const searchParams = await props.searchParams;
  const parsedPage = Number.parseInt(searchParams.page ?? "1", 10);
  const selectedCluster = BLOG_CLUSTER_GROUPS.includes((searchParams.cluster ?? "") as (typeof BLOG_CLUSTER_GROUPS)[number])
    ? (searchParams.cluster as (typeof BLOG_CLUSTER_GROUPS)[number])
    : "";
  const selectedLevel =
    searchParams.level === "core" || searchParams.level === "mid_tail" || searchParams.level === "long_tail"
      ? searchParams.level
      : "";
  const query = (searchParams.q ?? "").trim().toLowerCase();

  const filteredPosts = allPosts.filter((post) => {
    if (selectedCluster && post.clusterGroup !== selectedCluster) {
      return false;
    }
    if (selectedLevel && post.keywordLevel !== selectedLevel) {
      return false;
    }
    if (
      query &&
      !post.title.toLowerCase().includes(query) &&
      !post.description.toLowerCase().includes(query) &&
      !post.keywords.some((keyword) => keyword.toLowerCase().includes(query))
    ) {
      return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / POSTS_PER_PAGE));
  const page = Number.isFinite(parsedPage) ? Math.min(Math.max(parsedPage, 1), totalPages) : 1;
  const start = (page - 1) * POSTS_PER_PAGE;
  const visiblePosts = filteredPosts.slice(start, start + POSTS_PER_PAGE);

  const makePageUrl = (targetPage: number) => {
    const qp = new URLSearchParams();
    qp.set("page", String(targetPage));
    if (selectedCluster) {
      qp.set("cluster", selectedCluster);
    }
    if (selectedLevel) {
      qp.set("level", selectedLevel);
    }
    if (query) {
      qp.set("q", query);
    }
    return `/blog?${qp.toString()}`;
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.18em] text-cyan-200">WELL STREAK BLOG</p>
          <h1 className="mt-3 font-[var(--font-space-grotesk)] text-4xl font-bold sm:text-6xl">
            AI Workforce Knowledge Engine
          </h1>
          <p className="mt-4 max-w-3xl muted">
            Deep guides for founders, operators, and growth teams implementing AI employees across sales, support, and HR workflows.
          </p>
          <p className="mt-2 text-sm text-cyan-100/85">
            {allPosts.length} indexed articles. Filtered view: {filteredPosts.length}. Showing page {page} of {totalPages}.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/blog/performance" className="btn-ghost px-3 py-2 text-xs font-semibold">
              SEO Performance Dashboard
            </Link>
            <Link href="/ai-employee-roi-calculator" className="btn-ghost px-3 py-2 text-xs font-semibold">
              ROI Calculator
            </Link>
            <Link href="/ai-workforce-cost-comparison" className="btn-ghost px-3 py-2 text-xs font-semibold">
              Cost Comparison Tool
            </Link>
          </div>
        </section>

        <section className="mt-4 glass-card p-4 sm:p-5">
          <p className="text-xs font-semibold tracking-[0.15em] text-cyan-200">CLUSTER COVERAGE</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {coverage.map((cluster) => (
              <Link
                key={cluster.clusterGroup}
                href={`/blog?cluster=${cluster.clusterGroup}`}
                className={`rounded-xl border px-3 py-2 text-xs ${
                  selectedCluster === cluster.clusterGroup
                    ? "border-cyan-300 bg-cyan-500/15 text-cyan-100"
                    : "border-white/15 bg-white/5 text-white/80"
                }`}
              >
                <p className="font-semibold">{cluster.label.replace("Cluster ", "")}</p>
                <p className="mt-1 text-[10px] text-white/60">{cluster.articleCount} articles</p>
              </Link>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <Link href="/blog?level=core" className={`rounded-full border px-3 py-1 ${selectedLevel === "core" ? "border-cyan-300 text-cyan-100" : "border-white/15 text-white/80"}`}>
              Core
            </Link>
            <Link href="/blog?level=mid_tail" className={`rounded-full border px-3 py-1 ${selectedLevel === "mid_tail" ? "border-cyan-300 text-cyan-100" : "border-white/15 text-white/80"}`}>
              Mid-tail
            </Link>
            <Link href="/blog?level=long_tail" className={`rounded-full border px-3 py-1 ${selectedLevel === "long_tail" ? "border-cyan-300 text-cyan-100" : "border-white/15 text-white/80"}`}>
              Long-tail
            </Link>
            <Link href="/blog" className="rounded-full border border-white/15 px-3 py-1 text-white/80">
              Reset filters
            </Link>
          </div>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          {visiblePosts.map((post) => (
            <article key={post.slug} className="glass-card p-5 sm:p-6">
              <p className="text-xs text-cyan-200">
                {new Date(post.date).toLocaleDateString()} | {post.readingMinutes} min read | SEO {post.seoScore}
              </p>
              <h2 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold">{post.title}</h2>
              <p className="mt-2 muted">{post.description}</p>
              <p className="mt-2 text-[11px] text-cyan-100/70">
                {post.keywordLevel.replace("_", " ")} | {post.clusterGroup.replace("cluster_", "").replace(/_/g, " ")}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {post.keywords.slice(0, 4).map((keyword) => (
                  <span key={keyword} className="rounded-full border border-white/15 bg-white/5 px-2 py-1 text-[10px] text-white/75">
                    {keyword}
                  </span>
                ))}
              </div>
              <Link href={`/blog/${post.slug}`} className="btn-ghost mt-4 inline-flex px-4 py-2 text-sm font-semibold">
                Read Article
              </Link>
            </article>
          ))}
        </section>

        <section className="mt-8 flex items-center justify-between gap-3">
          <Link
            href={page > 1 ? makePageUrl(page - 1) : makePageUrl(1)}
            className={`btn-ghost px-4 py-2 text-sm font-semibold ${page <= 1 ? "pointer-events-none opacity-50" : ""}`}
          >
            Previous
          </Link>
          <p className="text-xs text-cyan-100/80">
            Page {page} / {totalPages}
          </p>
          <Link
            href={page < totalPages ? makePageUrl(page + 1) : makePageUrl(totalPages)}
            className={`btn-ghost px-4 py-2 text-sm font-semibold ${page >= totalPages ? "pointer-events-none opacity-50" : ""}`}
          >
            Next
          </Link>
        </section>
      </main>
    </div>
  );
}


