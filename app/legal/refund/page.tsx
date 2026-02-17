import { SiteHeader } from "@/app/components/site-header";

const sections = [
  {
    title: "1. Trial Period",
    body: "WellStreak provides a 7-day trial. No payment method is required to evaluate basic fit and onboarding readiness.",
  },
  {
    title: "2. Subscription Charges",
    body: "Paid plans are billed in advance by billing cycle. Charges become active once payment verification succeeds.",
  },
  {
    title: "3. Refund Eligibility",
    body: "Refund requests are reviewed case-by-case for duplicate charges, technical billing failures, or unauthorized transactions.",
  },
  {
    title: "4. Non-Refundable Cases",
    body: "Normal usage charges, completed billing cycles, and policy-violating usage are generally non-refundable.",
  },
  {
    title: "5. Request Process",
    body: "Send billing requests to support@wellstreak.io with invoice number, workspace email, and issue description within 7 days of charge.",
  },
];

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">
            Refund Policy
          </h1>
          <p className="mt-2 text-sm muted">Last updated: February 17, 2026</p>
        </section>

        <section className="mt-6 space-y-4">
          {sections.map((section) => (
            <article key={section.title} className="glass-card p-5 sm:p-6">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{section.title}</h2>
              <p className="mt-2 text-sm muted">{section.body}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
