import { SiteHeader } from "@/app/components/site-header";

const sections = [
  {
    title: "1. Agreement and Eligibility",
    content:
      "By accessing WellStreak-io, you agree to these Terms. You must be authorized to create and manage your organization account.",
  },
  {
    title: "2. Service Scope",
    content:
      "WellStreak-io provides a role-based AI workforce platform. Features include onboarding, AI employee management, training controls, conversation routing, analytics, referral tracking, and subscription billing.",
  },
  {
    title: "3. Account Responsibility",
    content:
      "You are responsible for maintaining account credentials, authorized team access, and lawful use of integrations and AI workflows configured in your workspace.",
  },
  {
    title: "4. Billing, Trial, and Plan Enforcement",
    content:
      "The platform offers a 7-day trial and paid plans. Subscription status controls feature access. Failed or expired payments may lock plan-restricted capabilities until resolved.",
  },
  {
    title: "5. Referral Program",
    content:
      "Referral rewards are applied only for valid paid conversions under platform referral rules. Fraud, self-referral abuse, or policy violations may void rewards.",
  },
  {
    title: "6. Acceptable Use",
    content:
      "You must not use the platform for unlawful activity, harassment, fraud, impersonation, data theft, or any purpose that violates applicable law or third-party rights.",
  },
  {
    title: "7. Data and IP",
    content:
      "You retain ownership of your uploaded business content. You grant necessary usage rights for the platform to process and deliver AI outputs within your workspace.",
  },
  {
    title: "8. Disclaimers and Liability",
    content:
      "AI output may require human review in sensitive contexts. WellStreak-io is provided on a commercial best-effort basis; liability is limited as permitted under applicable law.",
  },
  {
    title: "9. Termination",
    content:
      "We may suspend or terminate access for violation of these terms, abuse of services, or legal requirements. You can request workspace closure via support.",
  },
  {
    title: "10. Contact",
    content:
      "For legal notices and contract questions, contact support@wellstreak.io.",
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Terms and Conditions</h1>
          <p className="mt-2 text-sm muted">Last updated: February 16, 2026</p>
          <p className="mt-4 text-sm muted">
            These terms govern use of WellStreak-io, including platform access, billing, referrals, and permitted usage.
          </p>
        </section>

        <section className="mt-6 space-y-4">
          {sections.map((section) => (
            <article key={section.title} className="glass-card p-5 sm:p-6">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{section.title}</h2>
              <p className="mt-2 text-sm muted">{section.content}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
