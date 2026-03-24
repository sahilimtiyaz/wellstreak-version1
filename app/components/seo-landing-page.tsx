import Link from "next/link";
import { PublicShareBar } from "@/app/components/public-share-bar";
import { SiteHeader } from "@/app/components/site-header";
import {
  buildLandingSchemas,
  getLandingCanonicalUrl,
  getRelatedLandingPages,
  getSeoToolLinks,
  type SeoLandingPage,
} from "@/lib/seo-expansion";

export function SeoLandingPageView({ page }: { page: SeoLandingPage }) {
  const relatedPages = getRelatedLandingPages(page);
  const toolPages = getSeoToolLinks(page);
  const { articleSchema, breadcrumbSchema, faqSchema } = buildLandingSchemas(page);
  const canonicalUrl = getLandingCanonicalUrl(page.slug);

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">SEO LANDING PAGE</p>
          <h1 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">{page.h1}</h1>
          <p className="mt-4 max-w-4xl text-sm muted sm:text-base">{page.intro}</p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs">
            <Link href="/signup" className="btn-brand px-4 py-2 font-semibold">
              Start Free Trial
            </Link>
            <Link href="/tools" className="btn-ghost px-4 py-2 font-semibold">
              Explore AI Tools
            </Link>
            <Link href="/blog" className="btn-ghost px-4 py-2 font-semibold">
              Read AI Operations Guides
            </Link>
          </div>
        </section>

        <section className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-6">
            <article className="glass-card p-6 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">{page.workflowHeading}</h2>
              <p className="mt-3 text-sm muted sm:text-base">{page.workflowBody}</p>
            </article>

            <article className="glass-card p-6 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">{page.benefitsHeading}</h2>
              <ul className="mt-4 space-y-3 text-sm text-white/85 sm:text-base">
                {page.benefits.map((benefit) => (
                  <li key={benefit} className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                    {benefit}
                  </li>
                ))}
              </ul>
            </article>

            <article className="glass-card p-6 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">{page.exampleHeading}</h2>
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="text-xs font-semibold tracking-[0.1em] text-cyan-200">CUSTOMER MESSAGE</p>
                  <p className="mt-3 text-sm text-white/85">{page.exampleCustomerMessage}</p>
                </div>
                <div className="rounded-xl border border-cyan-300/20 bg-cyan-500/10 p-4">
                  <p className="text-xs font-semibold tracking-[0.1em] text-cyan-200">AI RESPONSE</p>
                  <p className="mt-3 text-sm text-white/90">{page.exampleAiResponse}</p>
                </div>
              </div>
            </article>

            <article className="glass-card p-6 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Frequently Asked Questions</h2>
              <div className="mt-4 space-y-3">
                {page.faq.map((item) => (
                  <div key={item.question} className="rounded-xl border border-white/10 bg-white/5 p-4">
                    <h3 className="text-base font-semibold text-white">{item.question}</h3>
                    <p className="mt-2 text-sm muted">{item.answer}</p>
                  </div>
                ))}
              </div>
            </article>

            <article className="rounded-2xl border border-cyan-300/25 bg-cyan-500/10 p-6 sm:p-7">
              <p className="text-xs font-semibold tracking-[0.14em] text-cyan-200">CALL TO ACTION</p>
              <h2 className="mt-3 font-[var(--font-space-grotesk)] text-2xl font-bold">{page.ctaTitle}</h2>
              <p className="mt-3 max-w-3xl text-sm text-white/85 sm:text-base">{page.ctaCopy}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
                  Try WellStreak AI
                </Link>
                <Link href="/pricing" className="btn-ghost px-4 py-2 text-sm font-semibold">
                  View Plans
                </Link>
                <a href={canonicalUrl} className="btn-ghost px-4 py-2 text-sm font-semibold">
                  Canonical URL
                </a>
              </div>
            </article>

            <PublicShareBar
              title={page.h1}
              url={canonicalUrl}
              text={page.metaDescription}
            />
          </div>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <section className="glass-card p-5">
              <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">RELATED PAGES</p>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                {relatedPages.map((related) => (
                  <Link key={related.slug} href={`/${related.slug}`} className="text-cyan-200 hover:text-cyan-100">
                    {related.h1}
                  </Link>
                ))}
              </div>
            </section>

            <section className="glass-card p-5">
              <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">FREE AI TOOLS</p>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                {toolPages.map((tool) => (
                  <Link key={tool.slug} href={`/tools/generators/${tool.slug}`} className="text-cyan-200 hover:text-cyan-100">
                    {tool.title}
                  </Link>
                ))}
              </div>
            </section>

            <section className="glass-card p-5">
              <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">PRODUCT LINKS</p>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                <Link href="/ai-sales-employee" className="text-cyan-200 hover:text-cyan-100">AI Sales Employee</Link>
                <Link href="/ai-hr-automation" className="text-cyan-200 hover:text-cyan-100">AI HR Automation</Link>
                <Link href="/ai-support-automation" className="text-cyan-200 hover:text-cyan-100">AI Support Automation</Link>
                <Link href="/ai-employee-roi-calculator" className="text-cyan-200 hover:text-cyan-100">AI Employee ROI Calculator</Link>
                <Link href="/automation-templates" className="text-cyan-200 hover:text-cyan-100">Automation Templates</Link>
                <Link href="/use-cases" className="text-cyan-200 hover:text-cyan-100">Use Cases</Link>
              </div>
            </section>

            <section className="glass-card p-5">
              <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">DISCOVERY HUBS</p>
              <div className="mt-3 flex flex-col gap-2 text-sm">
                <Link href="/seo/categories" className="text-cyan-200 hover:text-cyan-100">SEO Categories</Link>
                <Link href="/seo/latest" className="text-cyan-200 hover:text-cyan-100">Latest Pages</Link>
                <Link href="/seo/trending" className="text-cyan-200 hover:text-cyan-100">Trending Topics</Link>
              </div>
            </section>
          </aside>
        </section>
      </main>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
    </div>
  );
}
