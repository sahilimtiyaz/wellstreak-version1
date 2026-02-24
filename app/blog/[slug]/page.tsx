import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogAuthoritySidebar } from "@/app/components/blog-authority-sidebar";
import { BlogWhatsAppTrigger } from "@/app/components/blog-whatsapp-trigger";
import { SiteHeader } from "@/app/components/site-header";
import { getBlogPost, getBlogSlugs } from "@/lib/blog";

type BlogPostPageProps = {
  params: Promise<{ slug: string }>;
};

const INLINE_AUDIT_CTA_HTML = `
<section class="blog-inline-cta">
  <p class="blog-inline-cta-kicker">AI OPERATIONS AUDIT</p>
  <h3 class="blog-inline-cta-title">Most businesses lose 15-30% revenue due to operational gaps.</h3>
  <p class="blog-inline-cta-copy">Run a 60-second AI Revenue Audit.</p>
  <a href="/#ai-revenue-leakage-audit" class="blog-inline-cta-link">Run Free Audit</a>
</section>
`;

const BLOG_TOPIC_LINKS = [
  { href: "/blog?cluster=cluster_ai_sales", label: "AI Sales Systems" },
  { href: "/blog?cluster=cluster_ai_hr", label: "AI HR Automation" },
  { href: "/blog?cluster=cluster_ai_support", label: "AI Support Automation" },
  { href: "/blog?cluster=cluster_roi_cost_savings", label: "Revenue Optimization" },
  { href: "/blog?cluster=cluster_ai_for_smes", label: "AI Employee / AI Employees Team" },
  { href: "/blog?cluster=cluster_industry_use_cases", label: "Industry AI Use Cases" },
];

function insertInlineAuditCta(html: string) {
  const headingMarker = "</h2>";
  let headingIndex = -1;
  let offset = 0;

  for (let i = 0; i < 3; i += 1) {
    headingIndex = html.indexOf(headingMarker, offset);
    if (headingIndex === -1) {
      break;
    }
    offset = headingIndex + headingMarker.length;
  }

  if (headingIndex !== -1) {
    const insertionPoint = headingIndex + headingMarker.length;
    return `${html.slice(0, insertionPoint)}${INLINE_AUDIT_CTA_HTML}${html.slice(insertionPoint)}`;
  }

  const paragraphMarker = "</p>";
  let paragraphIndex = -1;
  offset = 0;
  for (let i = 0; i < 3; i += 1) {
    paragraphIndex = html.indexOf(paragraphMarker, offset);
    if (paragraphIndex === -1) {
      break;
    }
    offset = paragraphIndex + paragraphMarker.length;
  }

  if (paragraphIndex === -1) {
    return `${html}${INLINE_AUDIT_CTA_HTML}`;
  }
  const insertionPoint = paragraphIndex + paragraphMarker.length;
  return `${html.slice(0, insertionPoint)}${INLINE_AUDIT_CTA_HTML}${html.slice(insertionPoint)}`;
}

function addLazyLoadingToImages(html: string) {
  return html.replace(/<img\b([^>]*)>/gi, (_match, attrs: string) => {
    let nextAttrs = attrs;
    if (!/\bloading=/.test(nextAttrs)) {
      nextAttrs += ' loading="lazy"';
    }
    if (!/\bdecoding=/.test(nextAttrs)) {
      nextAttrs += ' decoding="async"';
    }
    return `<img${nextAttrs}>`;
  });
}

export async function generateStaticParams() {
  return getBlogSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata(props: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const post = getBlogPost(slug);
  if (!post) {
    return {
      title: "Blog Post Not Found | Well Streak",
    };
  }

  return {
    title: post.seoTitle,
    description: post.seoDescription,
    keywords: [post.primaryKeyword, ...post.secondaryKeywords, ...post.keywords].slice(0, 20),
    alternates: {
      canonical: post.canonicalUrl,
    },
    openGraph: {
      title: post.seoTitle,
      description: post.seoDescription,
      url: `https://wellstreakai.com/blog/${post.slug}`,
      type: "article",
      publishedTime: post.date,
      authors: [post.author],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

export default async function BlogPostPage(props: BlogPostPageProps) {
  const { slug } = await props.params;
  const post = getBlogPost(slug);
  if (!post) {
    notFound();
  }

  const faq = post.schemas.faq;
  const article = post.schemas.article;
  const breadcrumb = post.schemas.breadcrumb;
  const enhancedHtml = insertInlineAuditCta(addLazyLoadingToImages(post.html));

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article className="glass-card p-6 sm:p-10">
            <Link href="/blog" className="text-xs text-cyan-200">
              Back to Blog
            </Link>
            <p className="mt-3 text-xs text-cyan-200">
              {new Date(post.date).toLocaleDateString()} | {post.readingMinutes} min read | {post.author} | SEO {post.seoScore}
            </p>
            <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">{post.title}</h1>
            <p className="mt-4 text-base muted">{post.description}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
              <span className="rounded-full border border-white/20 bg-white/5 px-2 py-1 text-white/80">
                {post.clusterGroup.replace("cluster_", "").replace(/_/g, " ")}
              </span>
              <span className="rounded-full border border-white/20 bg-white/5 px-2 py-1 text-white/80">
                {post.keywordLevel.replace("_", " ")}
              </span>
              <span className="rounded-full border border-white/20 bg-white/5 px-2 py-1 text-white/80">
                {post.wordCount.toLocaleString()} words
              </span>
            </div>

            <div
              className="blog-content prose-invert mt-8 max-w-none space-y-4 text-white/90"
              dangerouslySetInnerHTML={{ __html: enhancedHtml }}
            />

            <section className="mt-8 rounded-xl border border-white/15 bg-white/5 p-4 sm:p-5">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Implementation Links</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {post.internalLinks.map((href) => (
                  <Link key={href} href={href} className="btn-ghost px-3 py-1 text-xs">
                    {href}
                  </Link>
                ))}
              </div>
              <h3 className="mt-4 text-sm font-semibold text-cyan-100">Related Articles</h3>
              <div className="mt-2 flex flex-col gap-1 text-sm">
                {post.relatedArticles.map((item) => (
                  <Link key={item.slug} href={`/blog/${item.slug}`} className="text-cyan-200 hover:text-cyan-100">
                    {item.title}
                  </Link>
                ))}
              </div>
              <h3 className="mt-4 text-sm font-semibold text-cyan-100">Authority References</h3>
              <div className="mt-2 flex flex-col gap-1 text-sm">
                {post.externalReferences.map((reference) => (
                  <a key={reference.url} href={reference.url} target="_blank" rel="noreferrer" className="text-cyan-200 hover:text-cyan-100">
                    {reference.label}
                  </a>
                ))}
              </div>
            </section>

            <section className="mt-8 rounded-xl border border-cyan-300/25 bg-cyan-500/8 p-4 sm:p-5">
              <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">CTA</p>
              <h2 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold">
                Build Your AI Workforce with Well Streak
              </h2>
              <p className="mt-2 muted">
                Deploy role-based AI employees with structured training and live channel routing.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
                  Start Free Trial
                </Link>
                <Link href="/pricing" className="btn-ghost px-4 py-2 text-sm font-semibold">
                  View Plans
                </Link>
              </div>
            </section>

            <section className="mt-8 rounded-xl border border-white/15 bg-white/5 p-4 sm:p-5">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Explore AI Operations Topics</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {BLOG_TOPIC_LINKS.map((topic) => (
                  <Link key={topic.href} href={topic.href} className="btn-ghost px-3 py-1 text-xs">
                    {topic.label}
                  </Link>
                ))}
              </div>
            </section>
          </article>
          <BlogAuthoritySidebar />
        </div>
      </main>
      <BlogWhatsAppTrigger />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(article),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumb),
        }}
      />
      {faq ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faq),
          }}
        />
      ) : null}
    </div>
  );
}

