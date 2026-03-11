import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { PublicShareBar } from "@/app/components/public-share-bar";
import { getDemoTranscript } from "@/lib/growth-distribution";

const BASE_URL = "https://wellstreakai.com";

type DemoTranscriptPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(props: DemoTranscriptPageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const transcript = getDemoTranscript(slug);

  if (!transcript) {
    return {};
  }

  const url = `${BASE_URL}/demo-transcripts/${transcript.slug}`;

  return {
    title: `${transcript.title} | Well Streak AI`,
    description: transcript.summary,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: `${transcript.title} | Well Streak AI`,
      description: transcript.summary,
      url,
      type: "article",
    },
  };
}

export default async function DemoTranscriptDetailPage(props: DemoTranscriptPageProps) {
  const { slug } = await props.params;
  const transcript = getDemoTranscript(slug);

  if (!transcript) {
    notFound();
  }

  const shareUrl = `${BASE_URL}/demo-transcripts/${transcript.slug}`;

  return (
    <PublicPageShell title={transcript.title} subtitle={transcript.summary} kicker="PUBLIC DEMO TRANSCRIPT">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-4">
          <article className="glass-card p-6 sm:p-7">
            <div className="space-y-3">
              {transcript.transcript.map((line, index) => (
                <div
                  key={`${line.speaker}-${index}`}
                  className={`max-w-[88%] rounded-2xl border px-4 py-3 text-sm ${
                    line.speaker === "customer"
                      ? "ml-auto border-cyan-300/20 bg-cyan-500/10 text-white/90"
                      : "border-white/10 bg-[#0c1529] text-white/80"
                  }`}
                >
                  <p className="text-[11px] font-semibold tracking-[0.12em] text-cyan-200">
                    {line.speaker === "customer" ? "CUSTOMER" : "AI EMPLOYEE"}
                  </p>
                  <p className="mt-2">{line.message}</p>
                </div>
              ))}
            </div>
          </article>

          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Why this transcript matters</h2>
            <p className="mt-3 text-sm text-white/80">{transcript.outcome}</p>
          </article>

          <PublicShareBar title={transcript.title} url={shareUrl} text={transcript.summary} />
        </section>

        <aside className="space-y-4">
          <section className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Related links</h2>
            <div className="mt-3 flex flex-col gap-2">
              {transcript.relatedLinks.map((href) => (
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
