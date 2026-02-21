import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";
import { getAllBlogPosts } from "@/lib/blog";

type BlogIndexPageProps = {
  searchParams: Promise<{ page?: string }>;
};

const POSTS_PER_PAGE = 24;

export const metadata: Metadata = {
  title: "Well Streak Blog | AI Workforce and Business Automation",
  description:
    "Actionable insights on AI workforce systems, SMB automation, lead conversion, and enterprise-ready AI employee deployment.",
  openGraph: {
    title: "Well Streak Blog",
    description:
      "Actionable insights on AI workforce systems, SMB automation, lead conversion, and enterprise-ready AI employee deployment.",
    type: "website",
  },
};

export default async function BlogIndexPage(props: BlogIndexPageProps) {
  const posts = getAllBlogPosts();
  const searchParams = await props.searchParams;
  const parsedPage = Number.parseInt(searchParams.page ?? "1", 10);
  const totalPages = Math.max(1, Math.ceil(posts.length / POSTS_PER_PAGE));
  const page = Number.isFinite(parsedPage) ? Math.min(Math.max(parsedPage, 1), totalPages) : 1;
  const start = (page - 1) * POSTS_PER_PAGE;
  const visiblePosts = posts.slice(start, start + POSTS_PER_PAGE);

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
            {posts.length} indexed articles. Showing page {page} of {totalPages}.
          </p>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          {visiblePosts.map((post) => (
            <article key={post.slug} className="glass-card p-5 sm:p-6">
              <p className="text-xs text-cyan-200">
                {new Date(post.date).toLocaleDateString()} | {post.readingMinutes} min read
              </p>
              <h2 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold">{post.title}</h2>
              <p className="mt-2 muted">{post.description}</p>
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
            href={page > 1 ? `/blog?page=${page - 1}` : "/blog?page=1"}
            className={`btn-ghost px-4 py-2 text-sm font-semibold ${page <= 1 ? "pointer-events-none opacity-50" : ""}`}
          >
            Previous
          </Link>
          <p className="text-xs text-cyan-100/80">
            Page {page} / {totalPages}
          </p>
          <Link
            href={page < totalPages ? `/blog?page=${page + 1}` : `/blog?page=${totalPages}`}
            className={`btn-ghost px-4 py-2 text-sm font-semibold ${page >= totalPages ? "pointer-events-none opacity-50" : ""}`}
          >
            Next
          </Link>
        </section>
      </main>
    </div>
  );
}


