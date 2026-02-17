import { SiteHeader } from "@/app/components/site-header";

const rules = [
  "Do not use the platform for fraud, phishing, social engineering, or impersonation.",
  "Do not process unlawful or unauthorized personal data through AI workflows.",
  "Do not attempt to bypass security controls, rate limits, or subscription enforcement.",
  "Do not deploy AI employees for harassment, hate, or harmful discrimination.",
  "Do not upload malware, exploit payloads, or content intended to disrupt infrastructure.",
  "Do not resell access in violation of subscription or licensing terms.",
];

export default function AcceptableUsePolicyPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">
            Acceptable Use Policy
          </h1>
          <p className="mt-2 text-sm muted">Last updated: February 17, 2026</p>
          <p className="mt-4 text-sm muted">
            This policy defines prohibited usage to protect customers, end users, and platform integrity.
          </p>
        </section>

        <section className="mt-6 glass-card p-5 sm:p-6">
          <ul className="space-y-3">
            {rules.map((rule) => (
              <li key={rule} className="glass-card-soft rounded-xl px-3 py-2 text-sm">
                {rule}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
