import { SiteHeader } from "@/app/components/site-header";

type Clause = {
  heading: string;
  points: string[];
};

const clauses: Clause[] = [
  {
    heading: "1.1 Purpose",
    points: [
      "This AI Usage Disclaimer defines the operational and legal boundaries for use of AI-generated outputs from WellStreak AI.",
      "This disclaimer is part of the legal framework and must be read with the Terms of Service and Acceptable Use Policy.",
    ],
  },
  {
    heading: "2.1 Nature of AI Outputs",
    points: [
      "AI-generated responses are probabilistic and may contain errors, omissions, outdated assumptions, or contextual mismatches.",
      "Outputs are designed for operational support and workflow acceleration, not guaranteed factual or legally binding advice.",
    ],
  },
  {
    heading: "2.2 No Professional Advice",
    points: [
      "WellStreak AI does not provide legal, tax, accounting, investment, or regulated professional advisory services.",
      "Customers must obtain qualified professional advice before making high-impact legal, financial, employment, or compliance decisions.",
    ],
  },
  {
    heading: "3.1 Customer Review Obligations",
    points: [
      "Customers are responsible for reviewing AI outputs before operational execution in sensitive workflows.",
      "Customers must validate factual claims, legal references, and strategic recommendations prior to external use.",
      "Customers are responsible for workforce and policy decisions informed by AI outputs.",
    ],
  },
  {
    heading: "4.1 Third-Party Model Dependencies",
    points: [
      "Model behavior depends on underlying third-party providers, service conditions, and prompt context.",
      "WellStreak AI does not guarantee uninterrupted model availability or universal consistency across providers.",
    ],
  },
  {
    heading: "5.1 Limitation and Risk Allocation",
    points: [
      "Use of AI outputs is at customer risk and discretion within applicable legal limits.",
      "Liability limits and dispute terms are governed by the Terms of Service and related legal policies.",
    ],
  },
  {
    heading: "6.1 Governing Law and Updates",
    points: [
      "This disclaimer is governed by laws of India and dispute resolution framework in the Terms of Service.",
      "WellStreak AI may revise this page to reflect legal or technical changes to AI operations.",
    ],
  },
];

export default function AiUsageDisclaimerPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">AI Usage Disclaimer</h1>
          <p className="mt-3 text-sm muted">
            Boundaries, risk allocation, and review responsibilities for AI-generated operational outputs.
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
