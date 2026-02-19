import { SiteHeader } from "@/app/components/site-header";

const sections = [
  {
    title: "1. Agreement to Terms",
    paragraphs: [
      "These Terms of Service govern your use of Well Streak AI websites, applications, APIs, integrations, and related services. By creating an account or using the platform, you agree to these terms on behalf of yourself and, where applicable, your organization.",
      "If you do not agree to these terms, do not access or use the services.",
    ],
  },
  {
    title: "2. Service Description",
    paragraphs: [
      "Well Streak provides a structured AI workforce platform that allows customers to hire role-based AI employees, configure training data, route conversations across channels, monitor analytics, and manage subscriptions.",
      "Features may evolve over time. We may add, modify, or retire specific capabilities in order to improve reliability, security, legal compliance, or product quality.",
    ],
  },
  {
    title: "3. Account and Workspace Responsibilities",
    paragraphs: [
      "Customers are responsible for maintaining accurate account information, securing credentials, and controlling access to workspace users and integrations.",
      "You are responsible for all activities under your account, including team actions, configured AI behavior, connected channels, and content uploaded to the platform.",
    ],
  },
  {
    title: "4. Acceptable Use and Compliance",
    paragraphs: [
      "You must use the service lawfully and in compliance with applicable regulations, contractual obligations, and third-party platform terms.",
      "Use that involves fraud, abuse, harassment, impersonation, unlawful surveillance, unauthorized data processing, or system disruption is prohibited and may lead to suspension or termination.",
    ],
  },
  {
    title: "5. Customer Data and AI Inputs",
    paragraphs: [
      "You retain ownership of your content and data. You grant Well Streak a limited license to host, process, and transmit such data only as required to operate and support the service.",
      "You are responsible for ensuring that uploaded data and integration activity are authorized, lawful, and consistent with your privacy obligations.",
    ],
  },
  {
    title: "6. Billing, Trials, and Subscription Enforcement",
    paragraphs: [
      "Well Streak may provide trial access for a limited period. Trial and paid feature access are controlled by subscription status and billing events.",
      "Paid plans are billed in advance per selected billing cycle. Failed or expired payment status may restrict access to subscription-gated capabilities until account status is restored.",
    ],
  },
  {
    title: "7. Referral Program Terms",
    paragraphs: [
      "Referral rewards are governed by the Referral Terms page and may require successful paid conversion, eligibility checks, and anti-fraud validation.",
      "Well Streak may withhold or reverse referral rewards for self-referrals, policy abuse, duplicate account structures, or payment disputes.",
    ],
  },
  {
    title: "8. Intellectual Property",
    paragraphs: [
      "The Well Streak platform, branding, software, and documentation are protected by intellectual property laws. Except for rights expressly granted, no license or ownership transfer is provided to customers.",
      "You may not reverse engineer, duplicate, resell, or exploit the service in ways that violate these terms or applicable law.",
    ],
  },
  {
    title: "9. Disclaimers",
    paragraphs: [
      "AI-generated outputs may not always be complete or appropriate for every context. Customers should apply human review for sensitive, regulated, or high-risk decisions.",
      "The service is provided on an as-available basis, subject to maintenance, external provider dependencies, and operational constraints.",
    ],
  },
  {
    title: "10. Limitation of Liability",
    paragraphs: [
      "To the fullest extent permitted by law, Well Streak and its affiliates are not liable for indirect, incidental, special, consequential, or punitive damages arising from service use.",
      "Total liability for direct damages is limited to the amount paid by the customer to Well Streak for the service in the period specified by applicable law or agreement.",
    ],
  },
  {
    title: "11. Suspension and Termination",
    paragraphs: [
      "We may suspend or terminate access where required for security, legal compliance, policy enforcement, or payment non-compliance. Customers may discontinue use at any time.",
      "Upon termination, data access and deletion workflows are handled according to applicable policies, contracts, and legal obligations.",
    ],
  },
  {
    title: "12. Governing Terms and Contact",
    paragraphs: [
      "These terms are interpreted and enforced according to applicable laws and contractual commitments between Well Streak and customer organizations.",
      "For contractual questions, legal notices, or policy requests, contact support@wellstreakai.com.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">Terms of Service</h1>
          <p className="mt-3 text-sm muted">
            These terms define your rights and obligations when using Well Streak AI for workforce automation and channel
            operations.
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


