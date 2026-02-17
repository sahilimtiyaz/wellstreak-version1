import { SiteHeader } from "@/app/components/site-header";

const controls = [
  "Tenant-scoped data isolation by company context",
  "Role-based access control (owner, admin, member, super_admin)",
  "Encrypted integration credential storage",
  "Webhook signature verification for payment and channel events",
  "Rate limiting and origin checks across API routes",
  "Audit logs for billing, admin, and security-sensitive actions",
];

export default function SecurityPage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">SECURITY</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">
            Security and Platform Trust
          </h1>
          <p className="mt-2 text-sm muted">
            WellStreak is designed for production operations with secure defaults, access controls, and auditable workflows.
          </p>
        </section>

        <section className="mt-6 glass-card p-5 sm:p-6">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">Core Controls</h2>
          <ul className="mt-4 space-y-3">
            {controls.map((control) => (
              <li key={control} className="glass-card-soft rounded-xl px-3 py-2 text-sm">
                {control}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm muted">
            To report vulnerabilities or security concerns, contact support@wellstreak.io.
          </p>
        </section>
      </main>
    </div>
  );
}
