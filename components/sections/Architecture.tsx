const channels = ["WhatsApp", "Instagram", "Website", "Telegram"];
const aiLayer = ["Sales AI", "Support AI", "HR AI"];
const outputs = ["Growth Analytics", "Performance Tracking", "Cost Optimization"];

export function Architecture() {
  return (
    <section className="mt-16">
      <div className="glass-card p-6 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">ARCHITECTURE</p>
        <h2 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">
          Enterprise Architecture. SMB Simplicity.
        </h2>

        <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:items-center">
          <article className="glass-card-soft rounded-xl p-4">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">CHANNELS</p>
            <ul className="mt-2 space-y-1 text-sm muted">
              {channels.map((item) => (
                <li key={item}>- {item}</li>
              ))}
            </ul>
          </article>

          <div className="hidden text-2xl text-cyan-200/80 lg:block">→</div>

          <article className="glass-card-soft rounded-xl p-4">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">AI LAYER</p>
            <ul className="mt-2 space-y-1 text-sm muted">
              {aiLayer.map((item) => (
                <li key={item}>- {item}</li>
              ))}
            </ul>
          </article>

          <div className="hidden text-2xl text-cyan-200/80 lg:block">→</div>

          <article className="glass-card-soft rounded-xl p-4">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">INSIGHTS</p>
            <ul className="mt-2 space-y-1 text-sm muted">
              {outputs.map((item) => (
                <li key={item}>- {item}</li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}

