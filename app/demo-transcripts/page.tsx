import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { getDemoTranscripts } from "@/lib/growth-distribution";

export const metadata: Metadata = {
  title: "Demo Transcripts | Well Streak AI",
  description:
    "Indexable demo conversations showing how Well Streak AI employees respond to leads, support requests, and booking inquiries.",
  alternates: {
    canonical: "https://wellstreakai.com/demo-transcripts",
  },
};

export default function DemoTranscriptsPage() {
  const transcripts = getDemoTranscripts();

  return (
    <PublicPageShell
      title="Indexable Demo Conversations"
      subtitle="Search-friendly transcript pages that show how AI employees respond to real customer situations."
      kicker="SEARCHABLE DEMO SYSTEM"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {transcripts.map((transcript) => (
          <article key={transcript.slug} className="glass-card p-5">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">{transcript.role.toUpperCase()}</p>
            <h2 className="mt-3 font-[var(--font-space-grotesk)] text-2xl font-semibold">{transcript.title}</h2>
            <p className="mt-3 text-sm text-white/75">{transcript.summary}</p>
            <div className="mt-4 flex gap-2">
              <Link href={`/demo-transcripts/${transcript.slug}`} className="btn-brand px-4 py-2 text-sm font-semibold">
                Read Transcript
              </Link>
              <Link href="/demo" className="btn-ghost px-4 py-2 text-sm font-semibold">
                Request Demo
              </Link>
            </div>
          </article>
        ))}
      </div>
    </PublicPageShell>
  );
}
