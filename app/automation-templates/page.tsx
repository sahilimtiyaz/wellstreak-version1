import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { getAutomationTemplates } from "@/lib/growth-distribution";

export const metadata: Metadata = {
  title: "Automation Templates | Well Streak AI",
  description:
    "Browse public automation templates for lead follow-up, support routing, Instagram DM response, booking automation, and follow-up recovery.",
  alternates: {
    canonical: "https://wellstreakai.com/automation-templates",
  },
  openGraph: {
    title: "Automation Templates | Well Streak AI",
    description:
      "Public automation templates designed for growth-stage businesses using Well Streak AI.",
    url: "https://wellstreakai.com/automation-templates",
    type: "website",
  },
};

export default function AutomationTemplatesPage() {
  const templates = getAutomationTemplates();

  return (
    <PublicPageShell
      title="Automation Template Marketplace"
      subtitle="Indexable automation pages that explain the workflow, the use case, and the fastest path to deployment."
      kicker="PUBLIC TEMPLATE LIBRARY"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {templates.map((template) => (
          <article key={template.slug} className="glass-card p-5">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">AUTOMATION TEMPLATE</p>
            <h2 className="mt-3 font-[var(--font-space-grotesk)] text-2xl font-semibold">{template.title}</h2>
            <p className="mt-3 text-sm text-white/75">{template.description}</p>
            <ul className="mt-4 space-y-2 text-sm text-white/75">
              {template.workflowSteps.slice(0, 3).map((step) => (
                <li key={step} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
                  {step}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href={`/automation-templates/${template.slug}`} className="btn-brand px-4 py-2 text-sm font-semibold">
                View Template
              </Link>
              <Link href="/signup" className="btn-ghost px-4 py-2 text-sm font-semibold">
                Install Template
              </Link>
            </div>
          </article>
        ))}
      </div>
    </PublicPageShell>
  );
}
