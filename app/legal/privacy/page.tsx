import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

export default function PrivacyPage() {
  return (
    <div className="app-shell min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-6 pb-20 pt-10">
        <h1 className="text-4xl font-bold">Privacy Policy</h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">Last updated: February 16, 2026</p>

        <section className="mt-8 card space-y-4 p-6 text-sm text-[var(--ink-muted)]">
          <p>
            WellStreak-io processes account, company, training, conversation, and billing data to operate AI employees
            for your business.
          </p>
          <p>
            Data is scoped by organization, and no cross-company access is allowed. Customer data is used only for
            configured automation workflows.
          </p>
          <p>
            Contact support for data deletion, access requests, or policy clarifications. For contractual conditions,
            see <Link href="/legal/terms" className="font-semibold text-[var(--brand)]">Terms and Conditions</Link>.
          </p>
        </section>
      </main>
    </div>
  );
}
