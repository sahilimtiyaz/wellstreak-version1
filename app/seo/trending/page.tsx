import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";
import { getTrendingSeoLandingPages } from "@/lib/seo-expansion";

export default function TrendingSeoPages() {
  const pages = getTrendingSeoLandingPages(60);

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">SEO DISCOVERY</p>
          <h1 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">Trending AI Operations Topics</h1>
          <p className="mt-4 max-w-4xl text-sm muted sm:text-base">
            High-intent pages covering industry automation, lead capture, AI roles, and conversion-focused workflows.
          </p>
        </section>

        <section className="mt-6 glass-card p-5 sm:p-6">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {pages.map((page) => (
              <Link key={page.slug} href={`/${page.slug}`} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-cyan-200 transition hover:border-cyan-300/35 hover:text-cyan-100">
                {page.h1}
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
