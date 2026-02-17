import { SiteHeader } from "@/app/components/site-header";

const sections = [
  {
    title: "1. Information We Collect",
    content:
      "We collect account details (name, email, role), organization details, AI training data submitted by your team, conversation logs, integration metadata, referral records, and subscription transactions required to run the platform.",
  },
  {
    title: "2. How We Use Data",
    content:
      "Data is used to authenticate users, isolate tenant records, generate role-based AI responses, monitor platform quality, detect abuse, process subscriptions, and provide support services.",
  },
  {
    title: "3. AI Data Processing",
    content:
      "WellStreak AI builds responses from structured business knowledge that you configure. We do not perform uncontrolled autonomous learning across customer organizations.",
  },
  {
    title: "4. Data Isolation and Security",
    content:
      "All records are scoped per company. Cross-company access is not permitted. We enforce route-level authorization, database access control, and secure key-based integrations.",
  },
  {
    title: "5. Sharing and Third Parties",
    content:
      "Data may be processed through trusted vendors strictly for platform operation, including Supabase (auth and storage), OpenAI/Anthropic/Google Gemini/Groq (LLM inference), Meta APIs (Facebook/Instagram/WhatsApp integrations), and Razorpay (payments). We do not sell customer data.",
  },
  {
    title: "6. Retention and Deletion",
    content:
      "We retain operational data only as long as needed for product delivery, legal compliance, and dispute resolution. You may request export or deletion through support channels or /api/meta/data-deletion.",
  },
  {
    title: "7. Your Rights",
    content:
      "You can request access, correction, export, or deletion of your data. For tenant-level requests, contact support from an authorized workspace owner/admin account.",
  },
  {
    title: "8. Contact",
    content:
      "For privacy requests, contact support@wellstreak.io with your company name, user email, and request category.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Privacy Policy</h1>
          <p className="mt-2 text-sm muted">Last updated: February 16, 2026</p>
          <p className="mt-4 text-sm muted">
            This policy explains how WellStreak-io handles personal and business data when you use the platform.
          </p>
        </section>

        <section className="mt-6 space-y-4">
          {sections.map((section) => (
            <article key={section.title} className="glass-card p-5 sm:p-6">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{section.title}</h2>
              <p className="mt-2 text-sm muted">{section.content}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
