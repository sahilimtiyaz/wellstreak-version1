import { CheckCircle2 } from "lucide-react";

const points = [
  "Business-isolated data",
  "Encrypted processing",
  "Role-based access",
  "No cross-client data exposure",
  "Transparent performance tracking",
];

export function Security() {
  return (
    <section className="mt-16">
      <div className="glass-card p-6 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">TRUST LAYER</p>
        <h2 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">
          Security & Operational Control Built In
        </h2>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {points.map((point) => (
            <article key={point} className="glass-card-soft flex items-center gap-2 rounded-xl px-4 py-3 text-sm">
              <CheckCircle2 size={16} className="text-cyan-200" />
              <span className="text-white/85">{point}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

