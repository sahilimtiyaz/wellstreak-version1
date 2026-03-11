import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { getIntegrationDirectory } from "@/lib/growth-distribution";

export const metadata: Metadata = {
  title: "Integrations Directory | Well Streak AI",
  description:
    "Explore Well Streak AI integration pages for business systems, workflow sync, and operational handoff flows.",
  alternates: {
    canonical: "https://wellstreakai.com/integrations",
  },
};

export default function IntegrationsDirectoryPage() {
  const integrations = getIntegrationDirectory();

  return (
    <PublicPageShell
      title="Integrations Directory"
      subtitle="Searchable integration pages that connect messaging workflows to the rest of your operating stack."
      kicker="INTEGRATION DIRECTORY"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {integrations.map((integration) => (
          <article key={integration.slug} className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">{integration.title}</h2>
            <p className="mt-3 text-sm text-white/75">{integration.summary}</p>
            <ul className="mt-4 space-y-2 text-sm text-white/70">
              {integration.bullets.map((bullet) => (
                <li key={bullet} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
                  {bullet}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex gap-2">
              <Link href={`/integrations/${integration.slug}`} className="btn-brand px-4 py-2 text-sm font-semibold">
                Open Page
              </Link>
              <Link href="/signup" className="btn-ghost px-4 py-2 text-sm font-semibold">
                Connect It
              </Link>
            </div>
          </article>
        ))}
      </div>
    </PublicPageShell>
  );
}
