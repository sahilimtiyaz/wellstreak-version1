import { SiteHeader } from "@/app/components/site-header";

const sections = [
  {
    title: "1. Trial Access",
    paragraphs: [
      "Well Streak offers a limited trial period for eligible new workspaces to evaluate product fit before paid commitment.",
      "Trial availability, duration, and feature scope may vary by plan and may be modified for risk, compliance, or operational reasons.",
    ],
  },
  {
    title: "2. Billing Model",
    paragraphs: [
      "Paid subscriptions are billed in advance according to the selected cycle. Charges are considered authorized when a valid account owner/admin initiates payment through the official billing workflow.",
      "Customers are responsible for reviewing plan selection, billing cadence, and workspace access prior to payment confirmation.",
    ],
  },
  {
    title: "3. Refund Eligibility",
    paragraphs: [
      "Refund requests may be considered for duplicate charges, confirmed unauthorized transactions, payment gateway errors, or material service delivery failures directly attributable to Well Streak.",
      "Each request is reviewed based on account history, invoice data, platform logs, and applicable payment provider records.",
    ],
  },
  {
    title: "4. Non-Refundable Scenarios",
    paragraphs: [
      "Generally non-refundable cases include completed billing periods with normal product access, customer-side configuration issues, or non-usage after activation.",
      "Refunds may also be denied for policy abuse, prohibited use violations, referral fraud, chargeback misuse, or contract breach.",
    ],
  },
  {
    title: "5. Request Process",
    paragraphs: [
      "To request a refund, contact support@wellstreakai.com with invoice number, workspace email, payment date, and detailed reason for request.",
      "Submit refund requests promptly after charge confirmation. Delayed requests may be denied if supporting logs are unavailable or risk obligations require retention enforcement.",
    ],
  },
  {
    title: "6. Decision and Processing Timeline",
    paragraphs: [
      "Well Streak aims to review valid refund requests within a reasonable operational window. If approved, processing timelines depend on payment provider settlement and bank handling cycles.",
      "Partial refunds, credits, or alternative remedies may be offered where appropriate based on case-specific circumstances.",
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
            This policy explains how Well Streak handles refund requests for subscription payments and billing disputes.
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


