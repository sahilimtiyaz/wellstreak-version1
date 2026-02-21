import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/app/components/site-header";
import { getBlogPost, getBlogSlugs } from "@/lib/blog";

type BlogPostPageProps = {
  params: Promise<{ slug: string }>;
};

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
    title: `${post.title} | Well Streak Blog`,
    description: post.description,
    keywords: post.keywords,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      title: post.title,
      description: post.description,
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

function faqSchema(post: NonNullable<ReturnType<typeof getBlogPost>>) {
  if (!post.faq || post.faq.length === 0) {
    return null;
  }

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: post.faq.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

function articleSchema(post: NonNullable<ReturnType<typeof getBlogPost>>) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    datePublished: post.date,
    author: {
      "@type": "Organization",
      name: post.author,
    },
    publisher: {
      "@type": "Organization",
      name: "Well Streak AI",
    },
    keywords: post.keywords.join(", "),
    description: post.description,
  };
}

export default async function BlogPostPage(props: BlogPostPageProps) {
  const { slug } = await props.params;
  const post = getBlogPost(slug);
  if (!post) {
    notFound();
  }

  const faq = faqSchema(post);
  const article = articleSchema(post);

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <article className="glass-card p-6 sm:p-10">
          <Link href="/blog" className="text-xs text-cyan-200">
            Back to Blog
          </Link>
          <p className="mt-3 text-xs text-cyan-200">
            {new Date(post.date).toLocaleDateString()} | {post.readingMinutes} min read | {post.author}
          </p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">{post.title}</h1>
          <p className="mt-4 text-base muted">{post.description}</p>

          <div
            className="blog-content prose-invert mt-8 max-w-none space-y-4 text-white/90"
            dangerouslySetInnerHTML={{ __html: post.html }}
          />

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
        </article>
      </main>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(article),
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

