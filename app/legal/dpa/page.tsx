import { SiteHeader } from "@/app/components/site-header";

const clauses = [
  {
    title: "1. Purpose and Scope",
    paragraphs: [
      "This Data Processing Agreement (DPA) applies when Well Streak processes personal data on behalf of a customer in connection with the Well Streak AI workforce platform.",
      "This DPA supplements the main service agreement and applies to personal data processed through account management, AI operations, integrations, analytics, support, and billing workflows.",
    ],
  },
  {
    title: "2. Roles of the Parties",
    paragraphs: [
      "Customer acts as the data controller for personal data submitted to or generated within its workspace. Well Streak acts as a data processor for service delivery and support activities.",
      "Where Well Streak determines purposes and means for independent legal obligations (for example, financial compliance records), Well Streak may act as an independent controller for that specific processing scope.",
    ],
  },
  {
    title: "3. Processing Instructions",
    paragraphs: [
      "Well Streak processes personal data only on documented customer instructions, as reflected in product configuration, support requests, and contractual requirements.",
      "If Well Streak believes an instruction violates applicable law, Well Streak may notify the customer and pause related processing until the issue is resolved.",
    ],
  },
  {
    title: "4. Categories of Data and Data Subjects",
    paragraphs: [
      "Data categories may include account identifiers, contact details, communication logs, support records, payment metadata, integration events, and AI training inputs.",
      "Data subjects may include customer representatives, employees, leads, prospects, candidates, end users, and authorized integration participants.",
    ],
  },
  {
    title: "5. Security Measures",
    paragraphs: [
      "Well Streak implements technical and organizational security controls appropriate to risk, including authentication safeguards, workspace-level access controls, rate limiting, audit logging, and encrypted handling of sensitive integration credentials.",
      "Security controls are reviewed and updated over time to address evolving product architecture, infrastructure, and threat patterns.",
    ],
  },
  {
    title: "6. Subprocessors",
    paragraphs: [
      "Well Streak may engage subprocessors to provide infrastructure, model inference, communication channels, and payments. Examples include Supabase, OpenAI, Anthropic, Google Gemini, Groq, Meta, and Razorpay.",
      "Subprocessors are engaged under contractual obligations requiring confidentiality and appropriate security standards for the services performed.",
    ],
  },
  {
    title: "7. International Transfers",
    paragraphs: [
      "When personal data is transferred across jurisdictions through subprocessors or infrastructure, Well Streak applies safeguards appropriate to legal and contractual requirements.",
      "Customers remain responsible for determining whether additional region-specific controls are needed for their compliance obligations.",
    ],
  },
  {
    title: "8. Assistance with Data Subject Requests",
    paragraphs: [
      "Well Streak provides commercially reasonable assistance to help customers respond to lawful requests related to access, correction, deletion, restriction, and portability.",
      "Customers should submit such requests through support channels with sufficient details to validate authority and scope.",
    ],
  },
  {
    title: "9. Incident Response",
    paragraphs: [
      "Well Streak maintains incident response procedures to investigate and contain potential security events involving customer data.",
      "Where legally required, Well Streak will notify affected customers without undue delay after confirming a reportable incident involving personal data processing under this DPA.",
    ],
  },
  {
    title: "10. Return and Deletion",
    paragraphs: [
      "Upon service termination, customers may request export or deletion of relevant workspace data, subject to legal retention requirements, fraud prevention obligations, and security logging necessities.",
      "Deletion requests are processed according to platform capabilities and applicable contractual timelines.",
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
            This DPA outlines Well Streak’s processing commitments for customer data used in platform delivery.
          </p>
          <p className="mt-2 text-sm text-white/70">Last updated: February 18, 2026</p>
        </section>

        <section className="mt-6 space-y-4">
          {clauses.map((clause) => (
            <article key={clause.title} className="glass-card p-5 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{clause.title}</h2>
              <div className="mt-3 space-y-3">
                {clause.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="text-sm muted sm:text-base">
                    {paragraph}
                  </p>
                ))}
              </div>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}


