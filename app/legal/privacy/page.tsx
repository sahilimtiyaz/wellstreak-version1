import { SiteHeader } from "@/app/components/site-header";

const sections = [
  {
    title: "1. Scope and Applicability",
    paragraphs: [
      "This Privacy Policy explains how Well Streak AI collects, uses, stores, and protects information when customers access the Well Streak platform, website, integrations, and support channels. It applies to workspace owners, team members, referral participants, and authorized users of connected channels.",
      "By using Well Streak services, you acknowledge that data processing occurs as described in this policy and related legal pages, including Terms of Service, Data Processing Agreement (DPA), and Cookie Policy.",
    ],
  },
  {
    title: "2. Information We Collect",
    paragraphs: [
      "We collect account and identity details such as name, email address, workspace role, authentication metadata, and session context required for secure platform access.",
      "We also collect organization and operational data including company profile details, AI training inputs, knowledge documents, channel integration metadata, subscription records, invoices, referral activity, support messages, and audit logs.",
    ],
  },
  {
    title: "3. How We Use Information",
    paragraphs: [
      "Information is used to provide and secure core services: user authentication, workspace setup, AI employee training and execution, conversation routing, usage analytics, billing operations, and customer support.",
      "Data may also be used for service reliability improvements, abuse prevention, legal compliance, and communication of critical product updates or policy notices.",
    ],
  },
  {
    title: "4. AI Processing Transparency",
    paragraphs: [
      "Well Streak is a structured AI workforce platform. AI responses are generated from model providers combined with training context configured by each workspace. We design the system to prioritize bounded instructions, company-scoped behavior, and operational reliability.",
      "We do not intentionally merge private business training data across separate customer organizations for shared autonomous learning.",
    ],
  },
  {
    title: "5. Subprocessors and Third-Party Services",
    paragraphs: [
      "Well Streak may use third-party providers for infrastructure and service delivery, including Supabase, OpenAI, Anthropic, Google Gemini, Groq, Meta platforms, and Razorpay. These processors are used only as required to deliver platform functionality.",
      "Where applicable, we apply contractual and technical safeguards appropriate to the service and data category involved.",
    ],
  },
  {
    title: "6. Data Retention",
    paragraphs: [
      "We retain customer data for as long as needed to provide services, maintain security records, resolve disputes, enforce agreements, and satisfy legal obligations.",
      "Retention periods may vary by data type (for example, billing records, audit events, and support history) and by jurisdictional requirements.",
    ],
  },
  {
    title: "7. Data Security",
    paragraphs: [
      "Well Streak applies technical and organizational controls designed to protect data confidentiality, integrity, and availability, including authentication controls, tenant-scoped access patterns, encryption practices, rate limiting, and webhook validation.",
      "No security program can guarantee absolute protection, but we continuously improve controls to reduce risk and respond quickly to security concerns.",
    ],
  },
  {
    title: "8. Your Rights and Choices",
    paragraphs: [
      "Depending on applicable law, users may request access, correction, deletion, portability, restriction, or objection for certain personal data processing. Workspace-level requests should be initiated by an authorized owner or admin.",
      "You may submit requests through support@wellstreakai.com or supported product endpoints for data deletion workflows.",
    ],
  },
  {
    title: "9. International Data Transfers",
    paragraphs: [
      "If data is transferred across regions through processors or infrastructure providers, Well Streak applies safeguards aligned with contractual and legal requirements where applicable.",
      "Customers are responsible for assessing their own regulatory obligations in jurisdictions where they operate.",
    ],
  },
  {
    title: "10. Policy Updates and Contact",
    paragraphs: [
      "We may update this policy to reflect platform, legal, or operational changes. Material updates will be reflected by revising the last-updated date and may be communicated through product notices or support channels.",
      "For privacy questions or requests, contact support@wellstreakai.com.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">Privacy Policy</h1>
          <p className="mt-3 text-sm muted">
            This policy describes how Well Streak AI handles personal and business information across product usage,
            integrations, support, and billing operations.
          </p>
          <p className="mt-2 text-sm text-white/70">Last updated: February 18, 2026</p>
        </section>

        <section className="mt-6 space-y-4">
          {sections.map((section) => (
            <article key={section.title} className="glass-card p-5 sm:p-7">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{section.title}</h2>
              <div className="mt-3 space-y-3">
                {section.paragraphs.map((paragraph) => (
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


