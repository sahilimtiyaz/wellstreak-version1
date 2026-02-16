import { SiteHeader } from "@/app/components/site-header";

const problems = [
  "SMBs lose leads because teams cannot reply in seconds, all day.",
  "Hiring 24/7 human sales and support operations is expensive.",
  "Most chatbot tools are generic and ignore business structure.",
  "Founders struggle with disconnected tools and no technical bandwidth.",
];

const solutions = [
  {
    title: "AI Employees by Role",
    detail: "Sales AI, Support AI, and HR AI with clear scope and controlled behavior.",
  },
  {
    title: "Structured Training Brain",
    detail: "Responses use company-defined knowledge, scripts, FAQs, and policy logic.",
  },
  {
    title: "Unified Channel Routing",
    detail: "Deploy once and route conversations across website chat and social channels.",
  },
];

const stats = [
  { value: "72%", label: "Faster first response time" },
  { value: "41%", label: "Lower missed-lead rate" },
  { value: "3.1x", label: "Higher support throughput" },
  { value: "24/7", label: "Always-active AI operations" },
];

const testimonials = [
  {
    quote:
      "WellStreak AI made our follow-up workflow instant. Our sales cycle shortened in the first month.",
    author: "A. Rao, Founder, ScalePilot",
  },
  {
    quote:
      "Support AI handles repetitive queries automatically and escalates with context when humans are needed.",
    author: "R. Kapoor, Ops Lead, Novalife",
  },
  {
    quote:
      "HR AI pre-screens candidates consistently and saves our team hours every week.",
    author: "N. Mehra, Director, Skyward Education",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-6 pb-24 pt-10">
        <section className="grid items-center gap-10 lg:grid-cols-2">
          <div className="animate-rise">
            <p className="inline-flex rounded-full border border-blue-400/30 bg-blue-500/10 px-3 py-1 text-xs font-semibold tracking-[0.16em] text-blue-200">
              WELLSTREAK AI
            </p>
            <h1 className="mt-5 font-[var(--font-space-grotesk)] text-5xl font-bold leading-[1.08] md:text-6xl">
              Structured AI Workforce for Sales, Support, and HR
            </h1>
            <p className="mt-6 max-w-xl text-lg muted">
              WellStreak-io helps businesses hire, train, and deploy role-based AI Employees across digital channels
              without technical complexity.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="/signup" className="btn-brand px-5 py-3">
                Start 7-Day Trial
              </a>
              <a href="/dashboard" className="btn-ghost px-5 py-3 font-semibold">
                Open Platform
              </a>
            </div>
          </div>

          <div className="relative h-[380px] w-full">
            <div className="hero-grid" />
            <div className="orb orb-a left-[12%] top-[12%] h-28 w-28" />
            <div className="orb orb-b left-[68%] top-[56%] h-24 w-24" />
            <div className="illustration-3d glass-card absolute left-1/2 top-1/2 w-[90%] -translate-x-1/2 -translate-y-1/2 p-6">
              <p className="text-xs font-semibold tracking-[0.14em] text-cyan-200">AI COMMAND CORE</p>
              <h3 className="mt-2 text-2xl font-bold">Realtime Workforce</h3>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="glass-card-soft rounded-xl p-3">
                  <p className="text-xs muted">Sales AI</p>
                  <p className="mt-1 text-xl font-bold">1.1s</p>
                </div>
                <div className="glass-card-soft rounded-xl p-3">
                  <p className="text-xs muted">Support AI</p>
                  <p className="mt-1 text-xl font-bold">97%</p>
                </div>
                <div className="glass-card-soft rounded-xl p-3">
                  <p className="text-xs muted">HR AI</p>
                  <p className="mt-1 text-xl font-bold">52</p>
                </div>
                <div className="glass-card-soft rounded-xl p-3">
                  <p className="text-xs muted">Channels</p>
                  <p className="mt-1 text-xl font-bold">Web + API</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-24">
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">PROBLEM</p>
          <h2 className="mt-3 font-[var(--font-space-grotesk)] text-4xl font-bold">Why SMB teams hit a growth ceiling</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {problems.map((problem) => (
              <article key={problem} className="glass-card p-5">
                <p className="muted">{problem}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-24">
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">SOLUTION</p>
          <h2 className="mt-3 font-[var(--font-space-grotesk)] text-4xl font-bold">WellStreak AI is a structured platform, not a random bot</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {solutions.map((solution) => (
              <article key={solution.title} className="glass-card p-5">
                <h3 className="font-[var(--font-space-grotesk)] text-2xl font-bold">{solution.title}</h3>
                <p className="mt-2 muted">{solution.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-24">
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">RESULTS</p>
          <h2 className="mt-3 font-[var(--font-space-grotesk)] text-4xl font-bold">Measured outcomes from AI workforce automation</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((item) => (
              <article key={item.value} className="glass-card p-5 text-center">
                <p className="font-[var(--font-space-grotesk)] text-4xl font-bold">{item.value}</p>
                <p className="mt-2 text-sm muted">{item.label}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-24">
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">TESTIMONIALS</p>
          <h2 className="mt-3 font-[var(--font-space-grotesk)] text-4xl font-bold">Teams use WellStreak AI to scale without added headcount</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {testimonials.map((item) => (
              <article key={item.author} className="glass-card p-5">
                <p className="muted">"{item.quote}"</p>
                <p className="mt-6 text-sm font-semibold">{item.author}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-24 grid gap-4 md:grid-cols-2">
          <article className="glass-card p-6">
            <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">PRICING</p>
            <h3 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold">Single AI</h3>
            <p className="mt-3 text-xl font-semibold">INR 2,999 / month</p>
            <p className="muted">INR 29,990 / year</p>
          </article>
          <article className="glass-card p-6">
            <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">PRICING</p>
            <h3 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold">Full AI Team</h3>
            <p className="mt-3 text-xl font-semibold">INR 7,499 / month</p>
            <p className="muted">INR 74,990 / year</p>
          </article>
        </section>

        <section className="mt-24 grid gap-6 lg:grid-cols-2">
          <article className="glass-card p-6">
            <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">TRIAL FORM</p>
            <h3 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold">Start your free trial onboarding</h3>
            <p className="mt-3 muted">Add your details and activate WellStreak AI in minutes.</p>
          </article>
          <form className="glass-card space-y-4 p-6">
            <input className="input" placeholder="Full Name" />
            <input className="input" type="email" placeholder="Work Email" />
            <input className="input" placeholder="Company Name" />
            <select className="input">
              <option>Business Goal</option>
              <option>Lead conversion</option>
              <option>Customer support automation</option>
              <option>HR screening automation</option>
            </select>
            <button type="button" className="btn-brand w-full px-5 py-3">
              Request Setup
            </button>
          </form>
        </section>
      </main>

      <footer className="mt-24 border-t border-blue-300/20 bg-[#081124]">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-6 py-14 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-[var(--font-space-grotesk)] text-2xl font-bold">WellStreak AI</p>
            <p className="mt-3 max-w-md text-sm muted">
              Structured AI workforce platform for businesses to hire, train, and deploy AI staff across channels.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold">Modules</p>
            <ul className="mt-3 space-y-2 text-sm muted">
              <li>Sales AI</li>
              <li>Support AI</li>
              <li>HR AI</li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">Company</p>
            <ul className="mt-3 space-y-2 text-sm muted">
              <li><a href="/legal/privacy">Privacy Policy</a></li>
              <li><a href="/legal/terms">Terms and Conditions</a></li>
              <li>support@wellstreak.io</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-blue-300/15 px-6 py-4 text-center text-xs muted">
          (c) 2026 WellStreak AI. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
