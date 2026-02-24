import { SiteHeader } from "@/app/components/site-header";

type Clause = {
  heading: string;
  points: string[];
};

const clauses: Clause[] = [
  {
    heading: "1.1 Policy Objective",
    points: [
      "This Acceptable Use Policy defines permitted and prohibited conduct when accessing or using WellStreak AI Services.",
      "This policy protects customers, end users, partners, and platform integrity, and forms part of the Terms of Service.",
    ],
  },
  {
    heading: "2.1 User Responsibility",
    points: [
      "You are responsible for all content, workflows, prompts, and integration actions configured in your workspace.",
      "You must ensure lawful data use, proper permissions, and compliance with third-party platform terms.",
      "You must implement human oversight for high-risk and regulated decision areas.",
    ],
  },
  {
    heading: "3.1 Prohibited Activities",
    points: [
      "You must not use the Services for fraud, deception, phishing, impersonation, or any illegal conduct.",
      "You must not use the Services to process personal data without lawful basis, notice, or required authorization.",
      "You must not distribute malware, exploit code, malicious scripts, or disruptive payloads via the Services.",
      "You must not perform harassment, hate speech, violent threats, or coercive communications using platform automations.",
      "You must not circumvent usage limits, access controls, billing mechanisms, or security protections.",
      "You must not use the Services for unauthorized surveillance, credential theft, social engineering, or similar abuse.",
      "You must not manipulate referrals, create synthetic accounts, or engage in payment abuse and chargeback misuse.",
    ],
  },
  {
    heading: "4.1 AI-Specific Restrictions",
    points: [
      "AI outputs must not be used as sole basis for legal, medical, financial, tax, or employment decisions without qualified human review.",
      "You must not intentionally configure AI workflows to generate unlawful, discriminatory, or harmful outcomes.",
      "You must not represent AI-generated output as guaranteed fact without validation appropriate to the use case.",
    ],
  },
  {
    heading: "5.1 Enforcement Actions",
    points: [
      "WellStreak AI may issue warnings, request remediation, restrict features, suspend integrations, suspend accounts, or terminate access based on severity and recurrence.",
      "Where legally required, WellStreak AI may preserve evidence and cooperate with competent authorities.",
      "Immediate suspension may be applied for urgent security, legal, or safety risks.",
    ],
  },
  {
    heading: "6.1 Reporting and Cooperation",
    points: [
      "Suspected misuse should be reported to support@wellstreakai.com with relevant evidence and context.",
      "Users are expected to cooperate with reasonable investigation and remediation requests related to policy enforcement.",
    ],
  },
  {
    heading: "7.1 Governing Law and Updates",
    points: [
      "This policy is interpreted under the laws of India and dispute framework set out in the Terms of Service.",
      "WellStreak AI may revise this policy to reflect legal, operational, security, and product changes.",
    ],
  },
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
            Platform conduct requirements for lawful and safe operation of WellStreak AI workflows.
          </p>
          <p className="mt-2 text-sm text-white/70">Last updated: February 24, 2026</p>
        </section>

        <section className="mt-6 space-y-4">
          {clauses.map((clause) => (
            <article key={clause.heading} className="glass-card p-5 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{clause.heading}</h2>
              <ul className="mt-3 space-y-2">
                {clause.points.map((point) => (
                  <li key={point} className="text-sm muted sm:text-base">
                    {point}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
