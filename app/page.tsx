import Link from "next/link";

const problems = [
  "Leads go cold because response times are too slow.",
  "24/7 support is expensive for small and mid-sized teams.",
  "Sales, support, and HR tools are disconnected.",
  "Generic bots do not follow company context or rules.",
];

const solutions = [
  {
    title: "Role-Based AI Employees",
    detail: "Deploy Sales AI, Support AI, and HR AI with clear responsibility boundaries.",
  },
  {
    title: "Structured Training",
    detail: "Train AI with your pricing, FAQs, policies, objection handling, and scripts.",
  },
  {
    title: "Multi-Channel Execution",
    detail: "Start with website chat now, then expand to WhatsApp and Instagram routing.",
  },
];

const testimonials = [
  {
    name: "Aditi Rao",
    role: "Founder, ScalePilot Agency",
    quote:
      "WellStreak AI cut our lead response time from 38 minutes to under 90 seconds across business hours and after-hours.",
  },
  {
    name: "Rohan Kapoor",
    role: "Ops Lead, Novalife Wellness",
    quote:
      "Support AI now handles repetitive FAQs instantly and escalates real edge cases to our team with context.",
  },
  {
    name: "Nikhil Mehra",
    role: "Director, Skyward Education",
    quote:
      "We use HR AI for first-level screening and have reduced admin overhead while improving candidate quality.",
  },
];

const results = [
  { metric: "72%", label: "Faster first response time" },
  { metric: "41%", label: "Reduction in missed leads" },
  { metric: "3.1x", label: "Increase in support throughput" },
  { metric: "24/7", label: "Always-on AI workforce availability" },
];

const plans = [
  {
    title: "Single AI",
    monthly: "INR 2,999 / month",
    yearly: "INR 29,990 / year",
    features: ["One AI employee", "Website chat", "Core analytics", "7-day free trial"],
  },
  {
    title: "Full AI Team",
    monthly: "INR 7,499 / month",
    yearly: "INR 74,990 / year",
    features: ["Sales + Support + HR AI", "Advanced routing", "Referral dashboard", "Priority support"],
    highlighted: true,
  },
];

export default function HomePage() {
  return (
    <div className="premium-shell min-h-screen overflow-x-hidden">
      <header className="sticky top-0 z-40 border-b border-white/30 bg-[#f4f8ff]/75 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0c6cf2] to-[#00a3a3] text-lg font-bold text-white">
              W
            </div>
            <div>
              <p className="font-[var(--font-space-grotesk)] text-lg font-bold">WellStreak AI</p>
              <p className="text-xs text-slate-600">AI Workforce Automation</p>
            </div>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-semibold text-slate-600 md:flex">
            <a href="#problem" className="hover:text-slate-900">
              Problem
            </a>
            <a href="#solution" className="hover:text-slate-900">
              Solution
            </a>
            <a href="#testimonials" className="hover:text-slate-900">
              Testimonials
            </a>
            <a href="#pricing" className="hover:text-slate-900">
              Pricing
            </a>
            <a href="#form" className="hover:text-slate-900">
              Form
            </a>
          </nav>
          <a href="#form" className="rounded-xl bg-[#0c6cf2] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-300/50">
            Start Free Trial
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-6 pb-20 pt-12">
        <section id="intro" className="grid items-center gap-10 lg:grid-cols-2">
          <div className="animate-rise">
            <p className="inline-flex rounded-full border border-blue-200 bg-white/80 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-[#0c6cf2]">
              WellStreak AI
            </p>
            <h1 className="mt-5 font-[var(--font-space-grotesk)] text-5xl font-bold leading-[1.08] text-slate-900 md:text-6xl">
              Hire, train, and deploy AI Employees that actually follow your business rules.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              WellStreak AI is not a generic chatbot builder. It is a structured AI workforce platform designed for
              SMBs to automate Sales, Support, and HR across digital channels.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#pricing" className="rounded-xl bg-[#0c6cf2] px-5 py-3 font-semibold text-white shadow-xl shadow-blue-300/60">
                View Pricing
              </a>
              <a href="#solution" className="rounded-xl border border-slate-200 bg-white px-5 py-3 font-semibold text-slate-900">
                Explore Solution
              </a>
            </div>
          </div>

          <div className="relative mx-auto h-[390px] w-full max-w-[520px] animate-float">
            <div className="absolute inset-0 rounded-[2.5rem] bg-gradient-to-br from-[#0c6cf2]/20 via-white/35 to-[#00a3a3]/30 blur-3xl" />
            <div className="illustration-orb absolute left-[52%] top-[10%] h-28 w-28 rounded-full bg-gradient-to-br from-cyan-300 to-blue-500 opacity-90" />
            <div className="illustration-orb-delayed absolute left-[15%] top-[55%] h-20 w-20 rounded-full bg-gradient-to-br from-teal-300 to-cyan-500 opacity-80" />
            <div className="card-3d-stack absolute left-1/2 top-1/2 w-[92%] -translate-x-1/2 -translate-y-1/2 rounded-[2rem] border border-white/40 bg-white/65 p-6 backdrop-blur-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Live AI Workforce</p>
              <h3 className="mt-2 text-2xl font-bold text-slate-900">Command Deck</h3>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-blue-100 bg-white/80 p-3">
                  <p className="text-sm text-slate-500">Sales AI</p>
                  <p className="text-xl font-bold text-slate-900">1.1s response</p>
                </div>
                <div className="rounded-xl border border-cyan-100 bg-white/80 p-3">
                  <p className="text-sm text-slate-500">Support AI</p>
                  <p className="text-xl font-bold text-slate-900">97% resolution</p>
                </div>
                <div className="rounded-xl border border-teal-100 bg-white/80 p-3">
                  <p className="text-sm text-slate-500">HR AI</p>
                  <p className="text-xl font-bold text-slate-900">52 hires screened</p>
                </div>
                <div className="rounded-xl border border-indigo-100 bg-white/80 p-3">
                  <p className="text-sm text-slate-500">Channels</p>
                  <p className="text-xl font-bold text-slate-900">Web + Social</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="problem" className="mt-24 animate-rise">
          <div className="section-head">
            <p className="section-tag">Problem</p>
            <h2 className="section-title">SMBs are losing growth because human-first operations cannot scale 24/7.</h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {problems.map((problem) => (
              <article key={problem} className="premium-card">
                <p className="text-base text-slate-700">{problem}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="solution" className="mt-24 animate-rise-delayed">
          <div className="section-head">
            <p className="section-tag">Solution</p>
            <h2 className="section-title">A structured AI workforce system, not random bot responses.</h2>
          </div>
          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {solutions.map((solution) => (
              <article key={solution.title} className="premium-card h-full">
                <h3 className="font-[var(--font-space-grotesk)] text-2xl font-bold text-slate-900">{solution.title}</h3>
                <p className="mt-3 text-slate-600">{solution.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="testimonials" className="mt-24">
          <div className="section-head animate-rise">
            <p className="section-tag">Testimonials</p>
            <h2 className="section-title">Teams using WellStreak AI see faster responses and cleaner operations.</h2>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {testimonials.map((item) => (
              <article key={item.name} className="premium-card animate-rise">
                <p className="text-slate-700">"{item.quote}"</p>
                <p className="mt-6 font-semibold text-slate-900">{item.name}</p>
                <p className="text-sm text-slate-500">{item.role}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="results" className="mt-24">
          <div className="section-head animate-rise">
            <p className="section-tag">Results</p>
            <h2 className="section-title">Performance outcomes that matter to revenue and customer retention.</h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {results.map((item) => (
              <article key={item.metric} className="premium-card text-center">
                <p className="font-[var(--font-space-grotesk)] text-4xl font-bold text-slate-900">{item.metric}</p>
                <p className="mt-2 text-sm text-slate-600">{item.label}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="pricing" className="mt-24">
          <div className="section-head animate-rise">
            <p className="section-tag">Pricing</p>
            <h2 className="section-title">Simple plans with a 7-day free trial and no-card start.</h2>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {plans.map((plan) => (
              <article
                key={plan.title}
                className={`premium-card relative overflow-hidden ${plan.highlighted ? "ring-2 ring-[#0c6cf2]/30" : ""}`}
              >
                {plan.highlighted ? (
                  <span className="absolute right-4 top-4 rounded-full bg-[#0c6cf2] px-3 py-1 text-xs font-semibold text-white">
                    Most Popular
                  </span>
                ) : null}
                <h3 className="font-[var(--font-space-grotesk)] text-2xl font-bold text-slate-900">{plan.title}</h3>
                <p className="mt-4 text-lg font-semibold text-slate-900">{plan.monthly}</p>
                <p className="text-sm text-slate-500">{plan.yearly}</p>
                <ul className="mt-5 space-y-2 text-sm text-slate-600">
                  {plan.features.map((feature) => (
                    <li key={feature}>• {feature}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section id="form" className="mt-24">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="premium-card animate-rise">
              <p className="section-tag">Trial Form</p>
              <h2 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold text-slate-900">
                Start your 7-day WellStreak AI free trial
              </h2>
              <p className="mt-3 text-slate-600">
                Share your business profile and goals. We will configure your first AI employee flow.
              </p>
            </div>
            <form className="premium-card animate-rise-delayed space-y-4">
              <input className="premium-input" placeholder="Full Name" />
              <input className="premium-input" placeholder="Work Email" type="email" />
              <input className="premium-input" placeholder="Company Name" />
              <select className="premium-input">
                <option>Primary Goal</option>
                <option>Lead conversion</option>
                <option>Customer support automation</option>
                <option>HR screening automation</option>
              </select>
              <button type="button" className="w-full rounded-xl bg-[#0c6cf2] px-5 py-3 font-semibold text-white shadow-xl shadow-blue-300/60">
                Request Setup Call
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer className="relative mt-24 border-t border-white/40 bg-gradient-to-br from-[#061a37] via-[#0d2a55] to-[#0a3f53] text-white">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_20%_20%,#3ab6ff,transparent_35%),radial-gradient(circle_at_85%_0%,#1dd7c8,transparent_30%)]" />
        <div className="relative mx-auto grid w-full max-w-7xl gap-8 px-6 py-14 md:grid-cols-4">
          <div className="md:col-span-2">
            <p className="font-[var(--font-space-grotesk)] text-2xl font-bold">WellStreak AI</p>
            <p className="mt-3 max-w-md text-sm text-blue-100/90">
              Structured AI workforce for SMBs to hire, train, and deploy digital employees across customer channels.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-cyan-100">Product</p>
            <ul className="mt-3 space-y-2 text-sm text-blue-100/90">
              <li>Sales AI</li>
              <li>Support AI</li>
              <li>HR AI</li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-cyan-100">Company</p>
            <ul className="mt-3 space-y-2 text-sm text-blue-100/90">
              <li>
                <Link href="/legal/privacy">Privacy Policy</Link>
              </li>
              <li>
                <Link href="/legal/terms">Terms & Conditions</Link>
              </li>
              <li>support@wellstreak.io</li>
            </ul>
          </div>
        </div>
        <div className="relative border-t border-white/10 px-6 py-4 text-center text-xs text-blue-100/80">
          © 2026 WellStreak AI. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
