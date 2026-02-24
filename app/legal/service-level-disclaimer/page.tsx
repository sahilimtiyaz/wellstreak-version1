import { SiteHeader } from "@/app/components/site-header";

type Clause = {
  heading: string;
  points: string[];
};

const clauses: Clause[] = [
  {
    heading: "1.1 Service-Level Position",
    points: [
      "This Service Level Disclaimer defines operational expectations for WellStreak AI platform availability and performance.",
      "Unless explicitly stated in a separately executed enterprise agreement, this page does not create a guaranteed uptime SLA.",
    ],
  },
  {
    heading: "2.1 Availability and Maintenance",
    points: [
      "WellStreak AI targets commercially reasonable service availability, subject to scheduled maintenance, emergency patches, and third-party dependencies.",
      "Maintenance windows may temporarily impact access, feature behavior, or response latency.",
    ],
  },
  {
    heading: "2.2 Third-Party Dependencies",
    points: [
      "Service experience can be affected by external providers including cloud infrastructure, payment gateways, model providers, and communication channel APIs.",
      "WellStreak AI is not responsible for external outages, API restrictions, policy changes, or delayed third-party incident recovery.",
    ],
  },
  {
    heading: "3.1 Performance Variability",
    points: [
      "Response times, automation quality, and throughput may vary based on workload volume, data quality, network conditions, integration health, and model provider performance.",
      "No warranty is provided that every workflow will execute with identical latency or output quality in all operating conditions.",
    ],
  },
  {
    heading: "4.1 Customer Responsibilities",
    points: [
      "Customers are responsible for maintaining valid credentials, approved integration configuration, and compliant data inputs.",
      "Customers must establish business continuity procedures appropriate for their operational risk profile.",
    ],
  },
  {
    heading: "5.1 Liability and Remedies",
    points: [
      "Service disruptions are governed by limitation and remedy provisions under the Terms of Service.",
      "Absent a signed SLA addendum, no automatic service credits are implied by this disclaimer.",
    ],
  },
  {
    heading: "6.1 Governing Law and Updates",
    points: [
      "This disclaimer is governed by laws of India and related dispute framework in the Terms of Service.",
      "WellStreak AI may revise this page to align with operational and legal updates.",
    ],
  },
];

export default function ServiceLevelDisclaimerPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">
            Service Level Disclaimer
          </h1>
          <p className="mt-3 text-sm muted">
            Service availability and performance expectation notice for the WellStreak AI platform.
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
