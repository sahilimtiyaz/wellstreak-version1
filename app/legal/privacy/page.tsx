import { SiteHeader } from "@/app/components/site-header";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-6 py-10">
        <section className="glass-card p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-4xl font-bold">Privacy Policy</h1>
          <p className="mt-2 text-sm muted">Last updated: February 16, 2026</p>
        </section>

        <section className="mt-6 glass-card space-y-4 p-6 text-sm muted">
          <p>
            WellStreak-io processes account, company, training, conversation, integration, referral, and subscription data
            to deliver structured AI workforce automation services.
          </p>
          <p>
            Data is company-scoped and is not shared across organizations. API operations use company context boundaries
            and role-based route protection.
          </p>
          <p>
            You can request data export or deletion through support@wellstreak.io.
          </p>
        </section>
      </main>
    </div>
  );
}
