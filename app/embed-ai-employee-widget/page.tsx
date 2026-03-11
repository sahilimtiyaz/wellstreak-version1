import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { PublicShareBar } from "@/app/components/public-share-bar";

const BASE_URL = "https://wellstreakai.com";
const snippet = `<script\n  src="https://wellstreakai.com/embed.js"\n  data-company="YOUR_COMPANY_ID"\n  data-role="sales"\n  data-title="Well Streak AI"\n  data-token="YOUR_WIDGET_TOKEN">\n</script>`;

export const metadata: Metadata = {
  title: "Embeddable AI Employee Widget | Well Streak AI",
  description:
    "Embed a Well Streak AI employee on your website and turn every embedded chat surface into a distribution channel.",
  alternates: {
    canonical: "https://wellstreakai.com/embed-ai-employee-widget",
  },
};

export default function EmbedAiEmployeeWidgetPage() {
  return (
    <PublicPageShell
      title="Embeddable AI Employee Widget"
      subtitle="Place a lightweight AI employee widget on your website. Every embed carries a powered-by link back to Well Streak AI."
      kicker="EMBEDDABLE DISTRIBUTION CHANNEL"
    >
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="space-y-4">
          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">Embed snippet</h2>
            <pre className="mt-4 overflow-x-auto rounded-2xl border border-white/10 bg-[#0c1529] p-4 text-sm text-white/85">{snippet}</pre>
            <p className="mt-3 text-sm text-white/75">
              The widget loads the same Well Streak AI conversation layer inside a small website chat surface and includes a powered-by attribution link.
            </p>
          </article>

          <article className="glass-card p-6 sm:p-7">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-semibold">What you need</h2>
            <ul className="mt-4 space-y-2 text-sm text-white/80">
              <li className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">A Well Streak AI workspace with an active plan</li>
              <li className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">Your company ID and widget token</li>
              <li className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">The script tag added to your website</li>
            </ul>
          </article>

          <PublicShareBar
            title="Embeddable AI Employee Widget"
            url={`${BASE_URL}/embed-ai-employee-widget`}
            text="Embed a Well Streak AI employee on any website with a powered-by attribution link."
          />
        </section>

        <aside className="space-y-4">
          <section className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">Next step</h2>
            <p className="mt-2 text-sm text-white/75">
              Create a workspace, generate a widget token inside your dashboard, and publish the snippet on your site.
            </p>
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
    </PublicPageShell>
  );
}
