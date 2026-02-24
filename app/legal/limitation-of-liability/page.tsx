import { SiteHeader } from "@/app/components/site-header";

type Clause = {
  heading: string;
  points: string[];
};

const clauses: Clause[] = [
  {
    heading: "1.1 Scope",
    points: [
      "This Limitation of Liability Policy clarifies liability allocation between WellStreak AI and users/customers of the Services.",
      "This policy supplements the Terms of Service and applies to the maximum extent permitted by applicable law.",
    ],
  },
  {
    heading: "2.1 Exclusion of Indirect Damages",
    points: [
      "WellStreak AI shall not be liable for indirect, incidental, special, exemplary, consequential, or punitive damages.",
      "Excluded damages include loss of profit, loss of data, business interruption, reputational harm, and loss of opportunity arising from use of the Services.",
    ],
  },
  {
    heading: "2.2 Third-Party and Integration Risks",
    points: [
      "WellStreak AI is not liable for outages, API changes, policy restrictions, data handling errors, or service failures caused by third-party providers.",
      "This includes external channel providers, model providers, infrastructure vendors, payment processors, and independent software integrations.",
    ],
  },
  {
    heading: "3.1 AI Output Limitation",
    points: [
      "AI-generated outputs are not guaranteed to be error-free or suitable for all contexts.",
      "WellStreak AI is not liable for decisions made solely on AI outputs without reasonable human review.",
    ],
  },
  {
    heading: "3.2 Aggregate Liability Cap",
    points: [
      "Subject to non-excludable legal rights, WellStreak AI aggregate liability for all claims shall not exceed fees paid by Customer during the three (3) months preceding the claim event.",
      "Claims must be supported by sufficient evidence and brought within applicable legal limitation periods.",
    ],
  },
  {
    heading: "4.1 Mandatory Exceptions",
    points: [
      "Nothing in this policy excludes liability that cannot be legally excluded under applicable law.",
      "Where applicable law imposes mandatory remedies, those remedies remain available to the extent required.",
    ],
  },
  {
    heading: "5.1 Governing Law and Dispute Resolution",
    points: [
      "This policy is governed by laws of India.",
      "Arbitration and jurisdiction terms follow the dispute framework set out in the Terms of Service.",
    ],
  },
  {
    heading: "6.1 Updates",
    points: [
      "WellStreak AI may update this limitation policy to reflect legal, risk, or service changes.",
      "Updated terms apply prospectively from publication date unless otherwise required by law.",
    ],
  },
];

export default function LimitationOfLiabilityPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">Limitation of Liability</h1>
          <p className="mt-3 text-sm muted">
            Liability boundaries and risk allocation principles for WellStreak AI service usage.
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
