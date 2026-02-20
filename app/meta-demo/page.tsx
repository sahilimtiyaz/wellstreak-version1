import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

export default function MetaDemoPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">REVIEW DEMO</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">
            Meta App Review Sandbox
          </h1>
          <p className="mt-2 text-sm muted">
            This route is dedicated to compliance reviewers testing OAuth flow, integration setup, and data deletion process.
          </p>
          <div className="mt-4">
            <Link href="/meta-review" className="btn-ghost inline-flex px-4 py-2 text-sm font-semibold">
              Open Full Meta Review Guide
            </Link>
          </div>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="glass-card p-5 sm:p-6">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Reviewer Steps</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm muted">
              <li>Open login and authenticate with test reviewer credentials.</li>
              <li>Go to integrations and run Facebook/Instagram OAuth connection.</li>
              <li>Verify connected status and webhook-ready flow.</li>
              <li>Submit deletion request via data deletion endpoint.</li>
            </ol>
          </article>

          <article className="glass-card p-5 sm:p-6">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Compliance Endpoints</h2>
            <div className="mt-3 space-y-2 text-sm">
              <p>
                Data deletion:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">/api/meta/data-deletion</code>
              </p>
              <p>
                OAuth start:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">/api/integrations/oauth/start</code>
              </p>
              <p>
                OAuth callback:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">/api/integrations/oauth/callback</code>
              </p>
              <p>
                Webhook callback:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">/api/integrations/webhook</code>
              </p>
              <p>
                Deauthorize callback:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">/api/meta/deauthorize</code>
              </p>
              <p>
                Manifest JSON:{" "}
                <code className="rounded bg-white/10 px-1 py-0.5">/api/meta/review-manifest</code>
              </p>
            </div>
            <div className="mt-4">
              <Link href="/dashboard/integrations" className="btn-brand inline-flex px-4 py-2 text-sm">
                Open Integrations
              </Link>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
