import { SiteHeader } from "@/app/components/site-header";

type Clause = {
  heading: string;
  points: string[];
};

const clauses: Clause[] = [
  {
    heading: "1.1 Ownership of Platform IP",
    points: [
      "All rights, title, and interest in WellStreak AI software, architecture, source code, interfaces, documentation, and branding remain the exclusive property of WellStreak AI and its licensors.",
      "No transfer of intellectual property ownership occurs through account registration, subscription purchase, or service access.",
    ],
  },
  {
    heading: "1.2 Limited License to Customers",
    points: [
      "Customers receive a limited, non-exclusive, non-transferable, revocable license to access and use the Services during active subscription periods and in accordance with legal terms.",
      "This license does not authorize resale, sublicensing, reverse engineering, or derivative platform replication.",
    ],
  },
  {
    heading: "2.1 Customer Content Rights",
    points: [
      "Customers retain ownership of original content and data uploaded to their workspace.",
      "Customers grant WellStreak AI a limited processing license necessary to host, secure, route, analyze, and support service functionality.",
    ],
  },
  {
    heading: "2.2 Restrictions",
    points: [
      "You must not copy, decompile, disassemble, or attempt to extract source code from proprietary WellStreak AI components except where required by non-waivable law.",
      "You must not remove proprietary notices, trademarks, or attribution marks from platform outputs and interfaces.",
    ],
  },
  {
    heading: "3.1 Trademark and Brand Use",
    points: [
      "WellStreak AI marks, logos, and brand assets may not be used without prior written authorization, except as expressly permitted by brand guidelines.",
      "Unauthorized brand usage that implies partnership, endorsement, or ownership may trigger enforcement actions.",
    ],
  },
  {
    heading: "4.1 Infringement Claims and Notice",
    points: [
      "If you believe your intellectual property rights are infringed through the Services, submit a written notice to support@wellstreakai.com with sufficient evidence.",
      "Notices should include rights owner identity, protected work description, infringement details, and good-faith declaration.",
    ],
  },
  {
    heading: "4.2 Enforcement and Remedies",
    points: [
      "WellStreak AI may remove or restrict allegedly infringing material, suspend accounts, or take legal action where required.",
      "False, abusive, or misleading infringement notices may result in policy enforcement under applicable agreements.",
    ],
  },
  {
    heading: "5.1 Governing Law and Updates",
    points: [
      "This policy is governed by laws of India and interpreted with the Terms of Service.",
      "WellStreak AI may update this policy to reflect legal, operational, or product changes.",
    ],
  },
];

export default function IntellectualPropertyPolicyPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">
            Intellectual Property Policy
          </h1>
          <p className="mt-3 text-sm muted">
            Ownership, licensing, and rights enforcement terms for WellStreak AI software and content.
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
