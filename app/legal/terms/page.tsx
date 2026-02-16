import { SiteHeader } from "@/app/components/site-header";

export default function TermsPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-6 py-10">
        <section className="glass-card p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-4xl font-bold">Terms and Conditions</h1>
          <p className="mt-2 text-sm muted">Last updated: February 16, 2026</p>
        </section>

        <section className="mt-6 glass-card space-y-4 p-6 text-sm muted">
          <p>
            WellStreak-io is a subscription-based AI workforce platform. Trial period is 7 days and paid plan access is
            controlled by active subscription status.
          </p>
          <p>
            Referral commissions and discounts are governed by referral rules and payment completion status.
          </p>
          <p>
            By using the platform, you agree to structured AI response behavior based on configured company knowledge and policies.
          </p>
        </section>
      </main>
    </div>
  );
}
