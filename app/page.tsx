import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

const modules = [
  {
    title: "Authentication + Onboarding",
    detail:
      "Email/password, Google login, role-protected access, and organization-level onboarding data capture.",
  },
  {
    title: "AI Employee System",
    detail:
      "Sales AI, Support AI, and HR AI with tone control, action constraints, and escalation behavior.",
  },
  {
    title: "Training Architecture",
    detail:
      "Company knowledge stored in structured blocks: product, pricing, FAQs, objections, and policy content.",
  },
  {
    title: "Multi-Platform Routing",
    detail:
      "Phase 1 includes Webchat and API-ready integration plumbing for WhatsApp, Instagram, and Messenger.",
  },
  {
    title: "Revenue Engine",
    detail:
      "7-day trial, Razorpay subscriptions, plan locks, referral commission, and conversion tracking.",
  },
  {
    title: "Control Dashboard",
    detail:
      "Conversation analytics, active employee monitoring, integration status, and quick operations panel.",
  },
];

export default function HomePage() {
  return (
    <div className="app-shell min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-6 pb-24 pt-14">
        <section className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="mb-4 inline-flex rounded-full border border-[var(--border)] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">
              B2B SaaS AI Workforce Automation
            </p>
            <h1 className="font-[var(--font-space-grotesk)] text-4xl font-bold leading-tight md:text-6xl">
              Structured AI Employees for Sales, Support, and HR.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-[var(--ink-muted)]">
              WellStreak-io helps SMBs hire, train, and deploy AI Employees that respond 24/7 under business-defined
              rules across web and messaging channels.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup" className="rounded-xl bg-[var(--brand)] px-5 py-3 font-semibold text-white">
                Start 7-Day Free Trial
              </Link>
              <Link href="/dashboard" className="rounded-xl border border-[var(--border)] bg-white px-5 py-3 font-semibold">
                Open Dashboard
              </Link>
            </div>
          </div>
          <div className="card-soft p-6 md:p-8">
            <p className="text-sm font-semibold text-[var(--brand)]">Core Value Proposition</p>
            <h2 className="mt-2 text-2xl font-bold">Replace repetitive workloads without increasing headcount.</h2>
            <ul className="mt-5 space-y-3 text-[var(--ink-muted)]">
              <li>24/7 lead response and support handling</li>
              <li>Company-scoped data isolation and role boundaries</li>
              <li>Structured prompt generation from controlled knowledge</li>
              <li>Subscription-ready SaaS architecture with referral logic</li>
            </ul>
          </div>
        </section>

        <section className="mt-16">
          <h2 className="font-[var(--font-space-grotesk)] text-3xl font-bold">Product Modules</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {modules.map((module) => (
              <article key={module.title} className="card p-5">
                <h3 className="text-lg font-semibold">{module.title}</h3>
                <p className="mt-2 text-sm text-[var(--ink-muted)]">{module.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-16 card p-6 md:p-8">
          <h2 className="text-2xl font-bold">Technical Stack</h2>
          <p className="mt-2 text-[var(--ink-muted)]">
            Next.js App Router + TypeScript + TailwindCSS + Supabase + OpenAI + Razorpay, deployed on Vercel.
          </p>
          <div className="mt-5 grid gap-3 text-sm text-[var(--ink-muted)] md:grid-cols-2">
            <p>Frontend: Next.js 14+ App Router</p>
            <p>Backend: API routes with modular service logic</p>
            <p>Database: Supabase PostgreSQL + Auth + RLS</p>
            <p>Payments: Razorpay orders + signature verification + webhooks</p>
          </div>
        </section>
      </main>
    </div>
  );
}
