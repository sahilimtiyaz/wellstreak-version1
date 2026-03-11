import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { PublicShareBar } from "@/app/components/public-share-bar";
import { buildSharePage } from "@/lib/growth-distribution";

const BASE_URL = "https://wellstreakai.com";

type SharePageProps = {
  params: Promise<{ shareId: string }>;
};

export async function generateMetadata(props: SharePageProps): Promise<Metadata> {
  const { shareId } = await props.params;
  const share = buildSharePage(shareId);

  if (!share) {
    return {};
  }

  const url = `${BASE_URL}/share/${shareId}`;

  return {
    title: `${share.title} | Shared with Well Streak AI`,
    description: share.summary,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: `${share.title} | Shared with Well Streak AI`,
      description: share.summary,
      url,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: `${share.title} | Shared with Well Streak AI`,
      description: share.summary,
    },
  };
}

export default async function SharePage(props: SharePageProps) {
  const { shareId } = await props.params;
  const share = buildSharePage(shareId);

  if (!share) {
    notFound();
  }

  const shareUrl = `${BASE_URL}/share/${shareId}`;

  return (
    <PublicPageShell
      title={share.title}
      subtitle="Public share page generated from a Well Streak AI output. This page is designed to travel, rank, and bring readers back into the product."
      kicker="PUBLIC SHAREABLE OUTPUT"
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="glass-card p-6 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.14em] text-cyan-200">TASK CONTEXT</p>
          <p className="mt-3 text-sm text-white/80">{share.summary}</p>

          <div className="mt-5 rounded-2xl border border-white/10 bg-[#0c1529] p-4 sm:p-5">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">INPUT</p>
            <p className="mt-2 text-sm text-white/80">{share.input || "No additional prompt was required."}</p>
          </div>

          <div className="mt-4 rounded-2xl border border-cyan-300/20 bg-cyan-500/10 p-4 sm:p-5">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">GENERATED CONTENT</p>
            <pre className="mt-3 whitespace-pre-wrap text-sm text-white/90">{share.output}</pre>
          </div>

          <div className="mt-4">
            <PublicShareBar title={share.title} url={shareUrl} text={share.summary} />
          </div>
        </section>

        <aside className="space-y-4">
          <section className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Try Well Streak AI</h2>
            <p className="mt-2 text-sm text-white/75">
              Create your workspace and generate structured sales, support, and workflow outputs inside one platform.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
                Start Free Trial
              </Link>
              <Link href={share.sourceHref} className="btn-ghost px-4 py-2 text-sm font-semibold">
                Open Source Page
              </Link>
            </div>
          </section>

          <section className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Related Pages</h2>
            <div className="mt-3 flex flex-col gap-2">
              {share.relatedLinks.map((href) => (
                <Link key={href} href={href} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2 text-sm text-white/80 transition hover:border-cyan-300/35 hover:text-white">
                  {href}
                </Link>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </PublicPageShell>
  );
}
