import { SiteHeader } from "@/app/components/site-header";

type Clause = {
  heading: string;
  points: string[];
};

const clauses: Clause[] = [
  {
    heading: "1.1 Purpose and Relationship to Other Terms",
    points: [
      "This Data Processing Agreement (\"DPA\") applies where WellStreak AI processes personal data on behalf of a customer in connection with the Services.",
      "This DPA supplements the Terms of Service and forms part of the contractual framework governing data processing activities.",
    ],
  },
  {
    heading: "1.2 Definitions",
    points: [
      "\"Controller\" means the entity determining purposes and means of personal data processing.",
      "\"Processor\" means the entity processing personal data on behalf of the Controller.",
      "\"Personal Data\" has the meaning assigned under applicable data protection laws.",
    ],
  },
  {
    heading: "2.1 Roles of the Parties",
    points: [
      "Customer acts as Controller for workspace data submitted by or on behalf of customer users.",
      "WellStreak AI acts as Processor when handling customer data to provide contracted Services.",
      "For limited legal and compliance operations (for example, accounting, fraud prevention), WellStreak AI may act as an independent Controller where required by law.",
    ],
  },
  {
    heading: "3.1 Nature and Purpose of Processing",
    points: [
      "Processing includes data hosting, routing, workflow execution, security monitoring, support handling, and service analytics required to provide the Services.",
      "WellStreak AI processes personal data only on documented customer instructions as reflected by product configuration and support requests, unless required by law.",
    ],
  },
  {
    heading: "3.2 Categories of Data and Data Subjects",
    points: [
      "Categories include account identifiers, communication records, operational metadata, uploaded documents, and integration event data.",
      "Data subjects may include customer employees, leads, candidates, support contacts, and authorized end users.",
    ],
  },
  {
    heading: "4.1 Security Measures",
    points: [
      "WellStreak AI applies technical and organizational controls including access management, role restrictions, tenant-scoped data access, secure credential handling, and logging controls.",
      "Security measures are reviewed and updated as technology, risk profile, and legal expectations evolve.",
    ],
  },
  {
    heading: "4.2 Personnel Confidentiality",
    points: [
      "Personnel with access to personal data are subject to confidentiality obligations and access minimization principles.",
      "Access to customer data is limited to operational necessity and authorized support/security functions.",
    ],
  },
  {
    heading: "5.1 Subprocessors",
    points: [
      "WellStreak AI may engage subprocessors for cloud hosting, AI inference, messaging, and payment operations.",
      "Subprocessors are subject to contractual safeguards appropriate to the processing scope and risk profile.",
      "Customers acknowledge that third-party providers may process data across jurisdictions under their own service terms.",
    ],
  },
  {
    heading: "5.2 International Transfers",
    points: [
      "Where cross-border processing occurs, WellStreak AI applies commercially reasonable safeguards consistent with legal obligations and contractual commitments.",
      "Customers remain responsible for determining whether additional regional controls are required for their legal obligations.",
    ],
  },
  {
    heading: "6.1 Data Subject Rights Assistance",
    points: [
      "WellStreak AI provides commercially reasonable assistance to enable customers to respond to lawful requests for access, correction, deletion, portability, and restriction.",
      "Requests must include sufficient details to validate requester authority and scope.",
    ],
  },
  {
    heading: "6.2 Incident Notification",
    points: [
      "WellStreak AI maintains incident response procedures for potential security events affecting customer data.",
      "Where required by applicable law, WellStreak AI will notify impacted customers without undue delay after confirming a reportable incident.",
    ],
  },
  {
    heading: "7.1 Retention, Return, and Deletion",
    points: [
      "Upon termination or request, WellStreak AI supports data return/export and deletion workflows for eligible data, subject to legal retention and security requirements.",
      "Certain records may be retained for compliance, dispute handling, fraud prevention, and audit obligations.",
    ],
  },
  {
    heading: "8.1 Audit and Compliance Cooperation",
    points: [
      "WellStreak AI provides reasonable information relevant to security and processing controls, subject to confidentiality and operational limits.",
      "Direct penetration testing or intrusive audits require prior written approval and mutually agreed scope.",
    ],
  },
  {
    heading: "9.1 Liability and Governing Law",
    points: [
      "Liability under this DPA is subject to limitations set forth in the Terms of Service unless otherwise agreed in writing.",
      "This DPA is governed by laws of India, with arbitration and dispute handling as specified in the Terms of Service.",
    ],
  },
  {
    heading: "10.1 Term and Updates",
    points: [
      "This DPA remains effective while WellStreak AI processes personal data on behalf of Customer.",
      "WellStreak AI may update this DPA to reflect legal, technical, and service delivery changes with prospective effect.",
    ],
  },
];

export default function DpaPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">
            Data Processing Agreement (DPA)
          </h1>
          <p className="mt-3 text-sm muted">
            Processor terms for personal data handling in the WellStreak AI Business Performance Operating System.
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
