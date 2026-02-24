import { SiteHeader } from "@/app/components/site-header";

type Clause = {
  heading: string;
  points: string[];
};

const clauses: Clause[] = [
  {
    heading: "1.1 Scope",
    points: [
      "This Refund Policy governs review and handling of subscription payment refund requests for WellStreak AI Services.",
      "This policy must be read with the Terms of Service and applicable billing terms shown at checkout.",
    ],
  },
  {
    heading: "2.1 Trial and Evaluation Window",
    points: [
      "Eligible workspaces may receive trial access prior to paid activation. Trial availability and duration may differ by plan.",
      "Customers are expected to evaluate fit during trial windows before initiating paid commitments.",
    ],
  },
  {
    heading: "3.1 Refund Consideration Criteria",
    points: [
      "Refunds may be considered for duplicate charges, verified unauthorized transactions, payment gateway anomalies, or material service failure directly attributable to WellStreak AI.",
      "Review decisions are based on transaction records, workspace activity logs, support history, and payment provider confirmations.",
    ],
  },
  {
    heading: "3.2 Generally Non-Refundable Cases",
    points: [
      "Completed billing periods with normal access and no verified platform-side billing error are typically non-refundable.",
      "Refunds are generally not available for customer-side non-use, misconfiguration, delays caused by third-party dependencies, or late cancellation after renewal.",
      "Policy abuse, fraudulent activity, chargeback misuse, or contractual breach may lead to denial of refund requests.",
    ],
  },
  {
    heading: "4.1 Request Submission",
    points: [
      "To request review, contact support@wellstreakai.com and include account email, invoice reference, payment date, and complete request reason.",
      "Requests should be submitted promptly after transaction posting. Delayed submissions may reduce eligibility where verification evidence is no longer available.",
    ],
  },
  {
    heading: "4.2 Review and Resolution Timeline",
    points: [
      "WellStreak AI aims to review valid requests in a commercially reasonable time window.",
      "Where approved, refund settlement timing depends on payment processor and banking network timelines.",
      "Where full refund is not applicable, partial credit or service adjustment may be offered based on case facts.",
    ],
  },
  {
    heading: "5.1 Tax, Banking, and Processor Fees",
    points: [
      "Taxes, bank charges, or third-party payment fees may be non-refundable where legally required or processor-controlled.",
      "Any refund amount may be adjusted to reflect unavoidable transaction costs where permitted by law.",
    ],
  },
  {
    heading: "6.1 Dispute and Escalation",
    points: [
      "If you disagree with a refund decision, you may submit additional evidence for re-evaluation within a reasonable period.",
      "Dispute handling is subject to governing law and arbitration framework described in the Terms of Service.",
    ],
  },
  {
    heading: "7.1 Policy Updates",
    points: [
      "This policy may be updated to reflect legal, operational, or payment infrastructure changes.",
      "Updated policy terms apply prospectively from publication date unless otherwise stated.",
    ],
  },
];

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">Refund Policy</h1>
          <p className="mt-3 text-sm muted">
            Billing refund governance for WellStreak AI subscription services.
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
