import { SiteHeader } from "@/app/components/site-header";

const items = [
  {
    title: "Essential Cookies",
    body: "Used for authentication session continuity, CSRF protection, and secure account access. These are required for core platform operation.",
  },
  {
    title: "Functional Storage",
    body: "Used to remember UI preferences such as theme mode, sidebar state, and workspace settings to improve operator experience.",
  },
  {
    title: "Security Cookies",
    body: "Used to detect suspicious behavior, support rate limiting, and protect API endpoints from misuse and cross-origin abuse.",
  },
  {
    title: "Analytics Signals",
    body: "Operational analytics are generated from platform events and conversation data rather than third-party ad trackers.",
  },
  {
    title: "Cookie Control",
    body: "Users can manage browser cookie preferences. Disabling essential cookies may limit authentication and workflow reliability.",
  },
];

export default function CookiePolicyPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LEGAL</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">
            Cookie Policy
          </h1>
          <p className="mt-2 text-sm muted">Last updated: February 17, 2026</p>
        </section>

        <section className="mt-6 space-y-4">
          {items.map((item) => (
            <article key={item.title} className="glass-card p-5 sm:p-6">
              <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">{item.title}</h2>
              <p className="mt-2 text-sm muted">{item.body}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  );
}
