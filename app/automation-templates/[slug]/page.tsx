import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { PublicShareBar } from "@/app/components/public-share-bar";
import { TemplateInstallButton } from "@/app/components/template-install-button";
import {
  buildTemplateSchema,
  getAutomationTemplate,
  getPublicShareUrl,
  getRelatedAutomationTemplates,
  getTemplateSharePayload,
} from "@/lib/growth-distribution";

const BASE_URL = "https://wellstreakai.com";

type TemplatePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(props: TemplatePageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const template = getAutomationTemplate(slug);

  if (!template) {
    return {};
  }

  const url = `${BASE_URL}/automation-templates/${template.slug}`;

  return {
    title: `${template.title} | Well Streak AI`,
    description: template.description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: `${template.title} | Well Streak AI`,
      description: template.description,
      url,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: `${template.title} | Well Streak AI`,
      description: template.description,
    },
  };
}

export default async function AutomationTemplatePage(props: TemplatePageProps) {
  const { slug } = await props.params;
  const template = getAutomationTemplate(slug);

  if (!template) {
    notFound();
  }

  const shareUrl = getPublicShareUrl(getTemplateSharePayload(template.slug));
  const schema = buildTemplateSchema(template);

  return (
    <PublicPageShell
      title={template.title}
      subtitle={template.summary}
      kicker="INDEXABLE AUTOMATION TEMPLATE"
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-4">
          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Workflow diagram</h2>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-white/80">
              {template.diagram.map((step, index) => (
                <div key={step} className="flex items-center gap-2">
                  <span className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">{step}</span>
                  {index < template.diagram.length - 1 ? <span className="text-white/40">-&gt;</span> : null}
                </div>
              ))}
            </div>
          </article>

          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">How this template works</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {template.workflowSteps.map((step, index) => (
                <div key={step} className="rounded-2xl border border-white/10 bg-[#0c1529] p-4">
                  <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">STEP {index + 1}</p>
                  <p className="mt-2 text-sm text-white/80">{step}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-white/75">{template.useCase}</p>
          </article>

          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Best fit</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {template.industryFit.map((entry) => (
                <span key={entry} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/75">
                  {entry}
                </span>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {template.channelFit.map((entry) => (
                <span key={entry} className="rounded-full border border-cyan-300/25 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-100">
                  {entry}
                </span>
              ))}
            </div>
          </article>

          <PublicShareBar title={template.title} url={shareUrl} text={template.description} />
        </section>

        <aside className="space-y-4">
          <section className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Install this template</h2>
            <p className="mt-2 text-sm text-white/75">
              Move this template into your automation workspace and start with a proven flow instead of a blank builder.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <TemplateInstallButton slug={template.slug} />
              <Link href="/signup" className="btn-ghost px-4 py-2 text-sm font-semibold">
                Start Free Trial
              </Link>
            </div>
          </section>

          <section className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Related templates</h2>
            <div className="mt-3 flex flex-col gap-2">
              {getRelatedAutomationTemplates(template.slug).map((related) => (
                <Link key={related.slug} href={`/automation-templates/${related.slug}`} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2 text-sm text-white/80 transition hover:border-cyan-300/35 hover:text-white">
                  {related.title}
                </Link>
              ))}
            </div>
          </section>
        </aside>
      </div>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema),
        }}
      />
    </PublicPageShell>
  );
}
