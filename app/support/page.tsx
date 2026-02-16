import { SiteHeader } from "@/app/components/site-header";

const faqs = [
  {
    q: "How are AI responses controlled?",
    a: "WellStreak AI uses structured prompts built from your stored company knowledge and role rules.",
  },
  {
    q: "Can we use WhatsApp and Instagram?",
    a: "Phase 1 includes website chat and API-ready structure. Social channels follow phased integration rollout.",
  },
  {
    q: "How is company data isolated?",
    a: "Data is organization-scoped with role-based access and dedicated company context in API operations.",
  },
];

export default function SupportPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">SUPPORT</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Help Center and support operations</h1>
          <p className="mt-3 muted">Contact support, check FAQs, and route technical issues quickly.</p>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Email Support</h2>
            <p className="mt-2 text-sm muted">support@wellstreak.io</p>
          </article>
          <article className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Ticket Logging</h2>
            <p className="mt-2 text-sm muted">Integrate your ticket id and company id for faster resolution.</p>
          </article>
        </section>

        <section className="mt-6 glass-card p-6">
          <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Frequently Asked Questions</h2>
          <div className="mt-4 space-y-3">
            {faqs.map((item) => (
              <article key={item.q} className="glass-card-soft rounded-xl p-4">
                <h3 className="font-semibold">{item.q}</h3>
                <p className="mt-1 text-sm muted">{item.a}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
