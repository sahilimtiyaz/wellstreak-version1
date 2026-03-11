import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AiGeneratorToolClient } from "@/app/tools/generators/AiGeneratorToolClient";
import { ToolsShell } from "@/components/tools/ToolsShell";
import { getSeoToolPage, getSeoToolPages } from "@/lib/seo-expansion";

type ToolGeneratorPageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return getSeoToolPages().map((tool) => ({ slug: tool.slug }));
}

export async function generateMetadata(props: ToolGeneratorPageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const tool = getSeoToolPage(slug);

  if (!tool) {
    return {};
  }

  const canonical = `https://wellstreakai.com/tools/generators/${tool.slug}`;

  return {
    title: `${tool.title} | Well Streak AI`,
    description: tool.description,
    alternates: {
      canonical,
    },
    openGraph: {
      title: `${tool.title} | Well Streak AI`,
      description: tool.description,
      url: canonical,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${tool.title} | Well Streak AI`,
      description: tool.description,
    },
  };
}

export default async function ToolGeneratorPage(props: ToolGeneratorPageProps) {
  const { slug } = await props.params;
  const tool = getSeoToolPage(slug);

  if (!tool) {
    notFound();
  }

  return (
    <ToolsShell title={tool.title} subtitle={tool.description} kicker="FREE AI GENERATOR TOOLS">
      <AiGeneratorToolClient slug={tool.slug} title={tool.title} description={tool.description} promptLabel={tool.promptLabel} placeholder={tool.placeholder} />

      <section className="mt-6 rounded-2xl border border-cyan-300/25 bg-cyan-500/10 p-5">
        <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Continue Exploring</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/tools" className="btn-ghost px-4 py-2 text-sm font-semibold">
            All Tools
          </Link>
          <Link href="/#ai-revenue-leakage-audit" className="btn-brand px-4 py-2 text-sm font-semibold">
            Run Revenue Audit
          </Link>
          <Link href="/ai-employee-demo" className="btn-ghost px-4 py-2 text-sm font-semibold">
            Try AI Employee Demo
          </Link>
          <Link href="/signup" className="btn-ghost px-4 py-2 text-sm font-semibold">
            Start Free Trial
          </Link>
        </div>
      </section>
    </ToolsShell>
  );
}

