export function ROIComparison() {
  return (
    <section className="mt-16">
      <div className="glass-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">ROI COMPARISON</p>
            <h2 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">Operational Reality Shift</h2>
          </div>
          <span className="rounded-full border border-emerald-300/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-200">
            15–35% Operational Lift Potential
          </span>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <article className="glass-card-soft rounded-xl border border-rose-300/20 p-5">
            <p className="text-xs font-semibold tracking-[0.14em] text-rose-200">WITHOUT AI</p>
            <ul className="mt-3 space-y-2 text-sm muted">
              <li>- Missed leads</li>
              <li>- Manual follow-ups</li>
              <li>- High salary burn</li>
              <li>- No performance visibility</li>
            </ul>
          </article>

          <article className="glass-card-soft rounded-xl border border-cyan-300/20 p-5">
            <p className="text-xs font-semibold tracking-[0.14em] text-cyan-200">WITH WELLSTREAK AI</p>
            <ul className="mt-3 space-y-2 text-sm muted">
              <li>- 24/7 qualification</li>
              <li>- Structured workflows</li>
              <li>- Lower operational cost</li>
              <li>- Real-time analytics</li>
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}

