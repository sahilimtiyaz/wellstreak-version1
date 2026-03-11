import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { PublicShareBar } from "@/app/components/public-share-bar";
import { buildDirectoryFaq, buildIntegrationOverview, getIntegrationEntry } from "@/lib/growth-distribution";

const BASE_URL = "https://wellstreakai.com";

type IntegrationPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata(props: IntegrationPageProps): Promise<Metadata> {
  const { slug } = await props.params;
  const integration = getIntegrationEntry(slug);

  if (!integration) {
    return {};
  }

  return {
    title: `${integration.title} | Well Streak AI`,
    description: integration.summary,
    alternates: {
      canonical: `${BASE_URL}/integrations/${integration.slug}`,
    },
  };
}

export default async function IntegrationDetailPage(props: IntegrationPageProps) {
  const { slug } = await props.params;
  const integration = getIntegrationEntry(slug);

  if (!integration) {
    notFound();
  }

  const shareUrl = `${BASE_URL}/integrations/${integration.slug}`;
  const overview = buildIntegrationOverview(integration);
  const schema = buildDirectoryFaq(integration.title);

  return (
    <PublicPageShell title={integration.title} subtitle={integration.summary} kicker="PUBLIC INTEGRATION PAGE">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-4">
          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Overview</h2>
            <p className="mt-3 text-sm text-white/80">{overview.intro}</p>
            <p className="mt-3 text-sm text-white/75">{overview.workflow}</p>
          </article>
          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Common workflow outcomes</h2>
            <ul className="mt-4 space-y-2 text-sm text-white/80">
              {integration.bullets.map((bullet) => (
                <li key={bullet} className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">
                  {bullet}
                </li>
              ))}
            </ul>
          </article>
          <PublicShareBar title={integration.title} url={shareUrl} text={integration.summary} />
        </section>
        <aside className="space-y-4">
          <section className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Connect this workflow</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
                Start Free Trial
              </Link>
              <Link href="/dashboard/integrations" className="btn-ghost px-4 py-2 text-sm font-semibold">
                Open Integrations
              </Link>
            </div>
          </section>
        </aside>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
    </PublicPageShell>
  );
}
