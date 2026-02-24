const segments = [
  "Real Estate",
  "Agencies",
  "D2C Brands",
  "Service Businesses",
  "Education",
  "Consultants",
];

export function GrowthStage() {
  return (
    <section className="mt-16">
      <div className="glass-card p-6 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">GROWTH FOCUS</p>
        <h2 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">Designed for Scaling Teams</h2>

        <div className="mt-5 flex flex-wrap gap-2">
          {segments.map((segment) => (
            <span key={segment} className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-semibold text-white/85">
              {segment}
            </span>
          ))}
        </div>

        <p className="mt-5 text-sm muted sm:text-base">
          If you receive 100+ leads monthly, structured AI operations are no longer optional.
        </p>
      </div>
    </section>
  );
}

