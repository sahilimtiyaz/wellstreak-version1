import { SiteHeader } from "@/app/components/site-header";

const faqs = [
  {
    q: "How are AI responses controlled?",
    a: "Responses are generated from structured employee training blocks and role-specific behavior rules.",
  },
  {
    q: "Do you support WhatsApp and Instagram now?",
    a: "Phase 1 ships webchat and API-ready integrations. WhatsApp and Instagram are in the phased rollout.",
  },
  {
    q: "How is company data isolated?",
    a: "Every record is company-scoped. APIs require company context, and RLS policies are enabled per table.",
  },
];

export default function SupportPage() {
  return (
    <div className="app-shell min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-6 pb-20 pt-10">
        <h1 className="text-4xl font-bold">Help Center</h1>
        <p className="mt-2 text-[var(--ink-muted)]">
          Support requests, FAQ, and issue logging for WellStreak-io customers.
        </p>

        <section className="mt-8 card p-6">
          <h2 className="text-xl font-bold">Email Support</h2>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            Contact <a className="font-semibold text-[var(--brand)]">support@wellstreak.io</a> with your company id and
            issue details.
          </p>
        </section>

        <section className="mt-6 card p-6">
          <h2 className="text-xl font-bold">FAQs</h2>
          <div className="mt-4 space-y-4">
            {faqs.map((faq) => (
              <article key={faq.q} className="rounded-lg border border-[var(--border)] bg-white p-4">
                <h3 className="font-semibold">{faq.q}</h3>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">{faq.a}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
