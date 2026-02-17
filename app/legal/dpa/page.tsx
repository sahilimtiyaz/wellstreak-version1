import { SiteHeader } from "@/app/components/site-header";

const clauses = [
  {
    title: "1. Scope",
    body: "This Data Processing Agreement (DPA) applies when WellStreak processes personal data on behalf of a customer organization using the WellStreak AI platform.",
  },
  {
    title: "2. Roles",
    body: "Customer is the data controller. WellStreak acts as data processor for account, conversation, and integration data required to operate subscribed services.",
  },
  {
    title: "3. Processing Instructions",
    body: "WellStreak processes personal data only under documented customer instructions and service configuration, including AI employee training, routing, analytics, and support operations.",
  },
  {
    title: "4. Subprocessors",
    body: "Approved subprocessors may include Supabase, OpenAI, Anthropic, Google Gemini, Groq, Meta APIs, and Razorpay. Subprocessors are used only for service delivery and support.",
  },
  {
    title: "5. Security Measures",
    body: "Security controls include encryption in transit, integration token encryption, restricted admin access, audit logging, webhook signature validation, and tenant-isolated data architecture.",
  },
  {
    title: "6. Data Subject Requests",
    body: "Customers can submit access, correction, export, or deletion requests via support@wellstreak.io. WellStreak provides technical assistance to fulfill lawful requests.",
  },
  {
    title: "7. International Transfers",
    body: "Where data is transferred cross-border through subprocessors, WellStreak applies contractual and technical safeguards proportionate to risk and legal requirements.",
  },
  {
    title: "8. Deletion and Return",
    body: "Upon termination, customer may request export and deletion of tenant data, subject to legal retention obligations and security audit requirements.",
  },
];

export default function DpaPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">
            Data Processing Agreement
          </h1>
          <p className="mt-2 text-sm muted">Last updated: February 17, 2026</p>
        </section>

        <section className="mt-6 space-y-4">
          {clauses.map((clause) => (
            <article key={clause.title} className="glass-card p-5 sm:p-6">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{clause.title}</h2>
              <p className="mt-2 text-sm muted">{clause.body}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
