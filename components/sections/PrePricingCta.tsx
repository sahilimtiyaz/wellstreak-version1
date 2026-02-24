import Link from "next/link";

export function PrePricingCta() {
  return (
    <section className="mt-16">
      <div className="glass-card p-6 sm:p-8">
        <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">NEXT STEP</p>
        <h2 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">
          Ready to Replace Chaos With Structured Growth?
        </h2>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20want%20to%20book%20a%20strategy%20call."
            target="_blank"
            rel="noreferrer"
            className="btn-brand px-5 py-3"
          >
            Request Strategy Call
          </a>
          <Link href="/" className="btn-ghost px-5 py-3 font-semibold">
            Run Growth Audit Again
          </Link>
        </div>
      </div>
    </section>
  );
}

