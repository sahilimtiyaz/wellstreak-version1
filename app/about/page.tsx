import { SiteHeader } from "@/app/components/site-header";

const pillars = [
  {
    title: "Mission",
    body: "WellStreak builds a structured AI workforce layer so businesses can deploy reliable digital employees instead of generic bots.",
  },
  {
    title: "Why WellStreak",
    body: "Role-based AI, controlled training, and enterprise routing create predictable automation outcomes with measurable business impact.",
  },
  {
    title: "Security Standards",
    body: "Tenant isolation, auditable actions, webhook signature checks, and key management are built into platform architecture.",
  },
  {
    title: "Enterprise Ready",
    body: "Modular APIs, real-time analytics, subscription controls, and admin tooling support growth from startup to multi-team operations.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-10">
          <p className="text-xs font-semibold tracking-[0.18em] text-cyan-200">ABOUT WELLSTREAK AI</p>
          <h1 className="mt-3 font-[var(--font-space-grotesk)] text-4xl font-bold sm:text-6xl">
            AI Workforce Infrastructure for High-Performance Teams
          </h1>
          <p className="mt-5 max-w-4xl text-base muted sm:text-lg">
            WellStreak is designed for businesses that need real automation reliability. We combine human-defined rules,
            role-specific intelligence, and real-time orchestration so AI employees can operate safely across channels.
          </p>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          {pillars.map((pillar) => (
            <article key={pillar.title} className="glass-card p-5 sm:p-6">
              <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">{pillar.title}</h2>
              <p className="mt-3 muted">{pillar.body}</p>
            </article>
          ))}
        </section>

        <section className="mt-6 glass-card p-6 sm:p-8">
          <h2 className="font-[var(--font-space-grotesk)] text-3xl font-bold">AI Workforce Explanation</h2>
          <p className="mt-3 muted">
            Traditional support and sales automation tools often fail because they lack structure. WellStreak AI employees
            are designed as role-bound operators with training memory, behavior controls, escalation logic, and real channel
            integrations. This gives founders and operations leaders confidence that automation remains aligned with business standards.
          </p>
          <p className="mt-3 muted">
            Teams can hire AI employees, train them from approved business data, activate channels, and monitor performance from
            one command center. The result is an always-on workforce layer that scales response quality without scaling headcount.
          </p>
        </section>
      </main>
    </div>
  );
}

