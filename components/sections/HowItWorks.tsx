export function HowItWorks() {
  return (
    <section className="mt-16">
      <div className="glass-card p-6 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">WORKFLOW</p>
        <h2 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">
          How WellStreak AI Employees Operate Inside Your Business
        </h2>
        <p className="mt-2 text-sm muted sm:text-base">Not chatbots. Structured digital team members.</p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <article className="glass-card-soft rounded-xl border border-cyan-300/20 p-5 transition hover:-translate-y-1 hover:border-cyan-300/40 hover:shadow-[0_12px_36px_rgba(34,211,238,0.2)]">
            <h3 className="font-[var(--font-space-grotesk)] text-2xl font-bold">AI Sales Employee</h3>
            <ul className="mt-3 space-y-2 text-sm muted">
              <li>- Lead qualification</li>
              <li>- Follow-up automation</li>
              <li>- Deal temperature tagging</li>
              <li>- Close probability prediction</li>
            </ul>
          </article>

          <article className="glass-card-soft rounded-xl border border-cyan-300/20 p-5 transition hover:-translate-y-1 hover:border-cyan-300/40 hover:shadow-[0_12px_36px_rgba(34,211,238,0.2)]">
            <h3 className="font-[var(--font-space-grotesk)] text-2xl font-bold">AI Support Employee</h3>
            <ul className="mt-3 space-y-2 text-sm muted">
              <li>- Issue categorization</li>
              <li>- Smart routing</li>
              <li>- Escalation logic</li>
              <li>- Resolution tracking</li>
            </ul>
          </article>

          <article className="glass-card-soft rounded-xl border border-cyan-300/20 p-5 transition hover:-translate-y-1 hover:border-cyan-300/40 hover:shadow-[0_12px_36px_rgba(34,211,238,0.2)]">
            <h3 className="font-[var(--font-space-grotesk)] text-2xl font-bold">AI HR Employee</h3>
            <ul className="mt-3 space-y-2 text-sm muted">
              <li>- Candidate screening</li>
              <li>- Interview scheduling</li>
              <li>- Document collection</li>
              <li>- Onboarding automation</li>
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}

