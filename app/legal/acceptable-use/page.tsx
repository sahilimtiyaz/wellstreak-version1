import { SiteHeader } from "@/app/components/site-header";

const rules = [
  "You must not use Well Streak for fraud, phishing, deception, impersonation, or other illegal activity.",
  "You must not process personal data without lawful basis, authorization, or required notices to end users.",
  "You must not use AI employees for harassment, hate speech, violent threats, discrimination, or harmful coercion.",
  "You must not attempt to bypass security controls, rate limits, subscription enforcement, or access boundaries.",
  "You must not upload malware, exploit payloads, or content intended to damage systems or compromise third parties.",
  "You must not use the platform for unauthorized surveillance, credential theft, or social engineering campaigns.",
  "You must not resell, sublicense, or misuse the platform in violation of contract, law, or third-party terms.",
  "You must not create synthetic accounts, fake referrals, or any activity designed to exploit rewards or billing systems.",
];

const enforcement = [
  "Issue warnings and request remediation steps",
  "Suspend specific integrations or workspace functions",
  "Temporarily restrict account access",
  "Terminate accounts for severe or repeated violations",
  "Share information with legal authorities where required by law",
];

export default function AcceptableUsePolicyPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">
            Acceptable Use Policy
          </h1>
          <p className="mt-3 text-sm muted">
            This policy defines permitted and prohibited usage to protect customers, end users, and platform integrity.
          </p>
          <p className="mt-2 text-sm text-white/70">Last updated: February 18, 2026</p>
        </section>

        <section className="mt-6 glass-card p-5 sm:p-7">
          <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Prohibited Use</h2>
          <p className="mt-2 text-sm muted">
            Well Streak is intended for lawful, ethical business automation. The following behaviors are strictly prohibited:
          </p>
          <ul className="mt-4 space-y-2">
            {rules.map((rule) => (
              <li key={rule} className="glass-card-soft rounded-xl px-3 py-2 text-sm">
                {rule}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-4 glass-card p-5 sm:p-7">
          <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Enforcement Framework</h2>
          <p className="mt-2 text-sm muted">
            Depending on severity and recurrence, Well Streak may apply one or more of the following actions:
          </p>
          <ul className="mt-4 space-y-2">
            {enforcement.map((item) => (
              <li key={item} className="glass-card-soft rounded-xl px-3 py-2 text-sm">
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm muted">
            If you identify misuse on the platform, report details to support@wellstreakai.com.
          </p>
        </section>
      </main>
    </div>
  );
}


