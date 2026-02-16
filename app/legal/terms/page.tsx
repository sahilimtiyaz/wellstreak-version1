import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

export default function TermsPage() {
  return (
    <div className="app-shell min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-6 pb-20 pt-10">
        <h1 className="text-4xl font-bold">Terms and Conditions</h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">Last updated: February 16, 2026</p>

        <section className="mt-8 card space-y-4 p-6 text-sm text-[var(--ink-muted)]">
          <p>WellStreak-io is a subscription SaaS platform for role-based AI workforce automation.</p>
          <p>
            Trial access lasts 7 days with no card requirement. Paid plans are billed per selected cycle and are
            enforced through subscription status checks.
          </p>
          <p>
            Referral rewards are governed by platform rules: 10% commission on paid referrals and up to 5% discount
            for referred companies.
          </p>
          <p>
            By using the platform, you agree to configured automation behavior, data processing for AI responses, and
            policy definitions in the <Link href="/legal/privacy" className="font-semibold text-[var(--brand)]">Privacy Policy</Link>.
          </p>
        </section>
      </main>
    </div>
  );
}
