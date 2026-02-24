"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { RevenueLeakageCalculator } from "@/components/RevenueLeakageCalculator";
import { AIOperationsInsights } from "@/components/sections/AIOperationsInsights";
import { Architecture } from "@/components/sections/Architecture";
import { FAQ } from "@/components/sections/FAQ";
import { GrowthStage } from "@/components/sections/GrowthStage";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { PrePricingCta } from "@/components/sections/PrePricingCta";
import { ROIComparison } from "@/components/sections/ROIComparison";
import { Security } from "@/components/sections/Security";
import { loadClientCompanyContext } from "@/lib/client-context";

const painPoints = [
  "Leads drop because teams cannot respond in seconds around the clock.",
  "24/7 sales and support staffing is expensive for SMBs.",
  "Generic bot tools do not follow company-specific context and rules.",
  "Operations break across disconnected channels and siloed teams.",
];

const solutionBlocks = [
  {
    title: "Role-Based AI Employees",
    body: "Deploy Sales AI, Support AI, and HR AI with strict responsibilities, tone controls, and escalation boundaries.",
  },
  {
    title: "Structured Training Engine",
    body: "Feed business data once: services, pricing, FAQs, objection handling, scripts, and HR criteria.",
  },
  {
    title: "Unified Channel Routing",
    body: "Start with website chat and expand to WhatsApp, Instagram, Messenger, and Telegram through one control layer.",
  },
];

const results = [
  { value: "72%", label: "faster first response time" },
  { value: "41%", label: "fewer missed lead opportunities" },
  { value: "3.1x", label: "higher support throughput" },
  { value: "24/7", label: "continuous AI workforce availability" },
];

const testimonials = [
  {
    quote:
      "Well Streak AI moved our lead response from 20+ minutes to under 90 seconds. Conversion rate jumped in two weeks.",
    by: "A. Rao, Founder, ScalePilot",
  },
  {
    quote:
      "Support AI resolved repetitive tickets instantly and escalated only exceptions. We cut support load without losing quality.",
    by: "R. Kapoor, Ops Lead, Novalife",
  },
  {
    quote:
      "HR AI standardized screening and removed repetitive manual filtering. Our hiring pipeline became cleaner and faster.",
    by: "N. Mehra, Director, Skyward Education",
  },
];

export default function HomePage() {
  const [isWorkspaceReady, setIsWorkspaceReady] = useState(false);
  const [billingRequired, setBillingRequired] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [leadGoal, setLeadGoal] = useState("Lead conversion");
  const [leadLoading, setLeadLoading] = useState(false);
  const [leadStatus, setLeadStatus] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      const context = await loadClientCompanyContext();
      if (!active) {
        return;
      }
      setIsWorkspaceReady(Boolean(context?.companyId));
      setBillingRequired(
        Boolean(
          context?.companyId &&
            context?.subscriptionStatus &&
            ["expired", "cancelled", "past_due"].includes(context.subscriptionStatus),
        ),
      );
    };

    void load();
    return () => {
      active = false;
    };
  }, []);

  const submitLeadForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!leadName.trim() || !leadEmail.trim() || !leadCompany.trim()) {
      setLeadError("Please complete full name, work email, and company name.");
      return;
    }

    setLeadLoading(true);
    setLeadError(null);
    setLeadStatus(null);

    const response = await fetch("/api/support/tickets", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: leadName.trim(),
        email: leadEmail.trim(),
        subject: `Trial setup request: ${leadCompany.trim()}`,
        category: "onboarding",
        message: `Goal: ${leadGoal}. Company: ${leadCompany.trim()}. Requesting onboarding support call.`,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setLeadError(payload.error?.message ?? "Failed to submit setup request.");
      setLeadLoading(false);
      return;
    }

    setLeadStatus("Request submitted. Our onboarding team will reach out shortly.");
    setLeadLoading(false);
    setLeadName("");
    setLeadEmail("");
    setLeadCompany("");
    setLeadGoal("Lead conversion");
  };

  return (
    <div className="min-h-screen overflow-x-hidden grid-overlay">
      <SiteHeader />
      <main className="relative mx-auto w-full max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pb-24 sm:pt-10">
        <section className="relative grid items-center gap-8 lg:grid-cols-2">
          <div className="animate-rise">
            <p className="inline-flex rounded-full border border-cyan-300/40 bg-cyan-500/10 px-3 py-1 text-[10px] font-semibold tracking-[0.18em] text-cyan-200 sm:text-xs sm:tracking-[0.2em]">
              WELL STREAK AI WORKFORCE
            </p>
            <h1 className="mt-5 font-[var(--font-space-grotesk)] text-3xl font-bold leading-[1.04] sm:text-5xl md:text-6xl">
              Build a 24/7 AI Team for Sales, Support, and HR
            </h1>
            <p className="mt-6 max-w-xl text-base muted sm:text-lg">
              Well Streak AI is a structured AI Employee platform for SMBs. Hire, train, and deploy role-based AI across
              channels with business-defined rules and subscription-ready operations.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {isWorkspaceReady ? (
                <Link href={billingRequired ? "/dashboard/billing" : "/dashboard"} className="btn-brand px-5 py-3">
                  {billingRequired ? "Open Billing" : "Open Dashboard"}
                </Link>
              ) : (
                <Link href="/signup" className="btn-brand px-5 py-3">
                  Start Free Trial
                </Link>
              )}
              <Link
                href={isWorkspaceReady ? (billingRequired ? "/dashboard/billing" : "/chat") : "/pricing"}
                className="btn-ghost px-5 py-3 font-semibold"
              >
                {isWorkspaceReady ? (billingRequired ? "Upgrade Plan" : "Open AI Chat") : "View Pricing"}
              </Link>
            </div>
          </div>

          <div className="relative h-[320px] w-full overflow-hidden sm:h-[420px]">
            <div className="hero-grid" />
            <div className="orb orb-a left-[8%] top-[10%] h-28 w-28" />
            <div className="orb orb-b left-[72%] top-[58%] h-24 w-24" />
            <div className="orbit-ring absolute left-1/2 top-1/2 h-[240px] w-[240px] -translate-x-1/2 -translate-y-1/2 sm:h-[300px] sm:w-[300px]" />

            <article className="illustration-3d glass-card absolute left-1/2 top-1/2 w-[92%] -translate-x-1/2 -translate-y-1/2 p-4 sm:w-[88%] sm:p-6">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-cyan-200 sm:text-xs sm:tracking-[0.18em]">REALTIME COMMAND CORE</p>
              <h3 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">AI Workforce Pulse</h3>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="holo-panel rounded-xl p-3">
                  <p className="text-xs muted">Sales AI</p>
                  <p className="mt-1 text-lg font-bold sm:text-xl">1.1s avg reply</p>
                </div>
                <div className="holo-panel rounded-xl p-3">
                  <p className="text-xs muted">Support AI</p>
                  <p className="mt-1 text-lg font-bold sm:text-xl">97% issue triage</p>
                </div>
                <div className="holo-panel rounded-xl p-3">
                  <p className="text-xs muted">HR AI</p>
                  <p className="mt-1 text-lg font-bold sm:text-xl">52 candidates screened</p>
                </div>
                <div className="holo-panel rounded-xl p-3">
                  <p className="text-xs muted">Channels</p>
                  <p className="mt-1 text-lg font-bold sm:text-xl">Web + Social APIs</p>
                </div>
              </div>
            </article>
          </div>
        </section>

        <RevenueLeakageCalculator />

        <HowItWorks />
        <ROIComparison />
        <GrowthStage />
        <Architecture />
        <Security />
        <FAQ />
        <PrePricingCta />

        <section className="mt-14 overflow-hidden rounded-2xl border border-blue-300/20 bg-[#0b152d]/70 py-3">
          <div className="marquee-track flex gap-8 px-6 text-xs text-cyan-200 sm:text-sm">
            <span>Sales AI</span>
            <span>Support AI</span>
            <span>HR AI</span>
            <span>Structured Prompting</span>
            <span>Role Controls</span>
            <span>Escalation Rules</span>
            <span>24/7 Operations</span>
            <span>Multi-Channel Routing</span>
            <span>Conversation Analytics</span>
            <span>Referral Revenue Engine</span>
          </div>
        </section>

        <section className="relative mt-24">
          <div className="section-glow left-[10%] top-[5%]" />
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">PROBLEM</p>
          <h2 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">Most SMB teams cannot scale responses, quality, and uptime together</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {painPoints.map((point) => (
              <article key={point} className="tilt-card glass-card p-5">
                <p className="muted">{point}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="relative mt-24">
          <div className="section-glow right-[10%] top-[10%]" />
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">SOLUTION</p>
          <h2 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">
            Well Streak AI delivers a structured AI employee architecture, not a random chatbot layer
          </h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {solutionBlocks.map((item) => (
              <article key={item.title} className="tilt-card glass-card p-5">
                <h3 className="font-[var(--font-space-grotesk)] text-2xl font-bold">{item.title}</h3>
                <p className="mt-2 muted">{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-24 grid gap-8 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">RESULTS</p>
            <h2 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">Performance gains that impact revenue and retention</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {results.map((result) => (
                <article key={result.value} className="glass-card p-5">
                  <p className="font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">{result.value}</p>
                  <p className="mt-2 text-sm muted">{result.label}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="relative h-[340px] sm:h-[380px]">
            <div className="pulse-grid absolute inset-0 rounded-3xl" />
            <article className="illustration-3d glass-card absolute inset-4 p-4 sm:inset-8 sm:p-6">
              <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">PLATFORM LOOP</p>
              <div className="mt-4 space-y-3 text-sm">
                <div className="holo-panel rounded-xl px-3 py-2">1. Channel message received</div>
                <div className="holo-panel rounded-xl px-3 py-2">2. Role + platform routing executed</div>
                <div className="holo-panel rounded-xl px-3 py-2">3. Structured knowledge prompt generated</div>
                <div className="holo-panel rounded-xl px-3 py-2">4. AI response returned and stored</div>
                <div className="holo-panel rounded-xl px-3 py-2">5. Analytics + subscription checks updated</div>
              </div>
            </article>
          </div>
        </section>

        <section className="mt-24">
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">TESTIMONIALS</p>
          <h2 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">Teams use Well Streak AI to scale with fewer operational bottlenecks</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {testimonials.map((item) => (
              <article key={item.by} className="tilt-card glass-card p-5">
                <p className="break-words muted">"{item.quote}"</p>
                <p className="mt-6 text-sm font-semibold">{item.by}</p>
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
            <p className="mt-3 text-sm muted">7-day free trial, no card required.</p>
          </article>
          <article className="glass-card p-6">
            <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">PRICING</p>
            <h3 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold">Full AI Team</h3>
            <p className="mt-3 text-xl font-semibold">INR 7,499 / month</p>
            <p className="muted">INR 74,990 / year</p>
            <p className="mt-3 text-sm muted">Sales + Support + HR AI orchestration included.</p>
          </article>
        </section>

        <section className="mt-10 glass-card p-6 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">CUSTOM DEPLOYMENT</p>
          <h2 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">Custom AI Workforce Plan</h2>
          <p className="mt-2 text-sm muted sm:text-base">
            Build a Fully Customized AI Employee Team Designed for Your Business Funnel.
          </p>
          <div className="mt-5 grid gap-2 text-sm muted sm:grid-cols-2">
            <p>- Dedicated AI Sales Employee</p>
            <p>- AI HR Recruitment & Screening Employee</p>
            <p>- AI Customer Support Automation Employee</p>
            <p>- AI Marketing Funnel Employee (Lead Nurturing + Follow-ups)</p>
            <p>- AI Performance & ROI Tracking</p>
            <p>- Custom Workflow Integration</p>
            <p>- Business-Specific Strategy Setup</p>
            <p>- Funnel-Based Automation</p>
            <p>- Dedicated Optimization Guidance</p>
          </div>
          <p className="mt-4 text-sm text-slate-200">
            Designed for businesses that want complete AI workforce implementation across Sales, HR, Support & Marketing.
          </p>
          <a
            href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20want%20a%20Custom%20AI%20Workforce%20Plan%20for%20my%20business."
            target="_blank"
            rel="noreferrer"
            className="btn-brand mt-5 inline-flex px-5 py-3"
          >
            Request Custom AI Workforce Plan
          </a>
        </section>

        <section className="mt-24 grid gap-6 lg:grid-cols-2">
          <article className="glass-card p-6">
            <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">TRIAL FORM</p>
            <h3 className="mt-3 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">Start onboarding in under 5 minutes</h3>
            <p className="mt-3 muted">Submit your profile and deploy your first AI Employee flow.</p>
          </article>
          <form className="glass-card space-y-4 p-6" onSubmit={submitLeadForm}>
            <input className="input" placeholder="Full Name" value={leadName} onChange={(event) => setLeadName(event.target.value)} />
            <input className="input" type="email" placeholder="Work Email" value={leadEmail} onChange={(event) => setLeadEmail(event.target.value)} />
            <input className="input" placeholder="Company Name" value={leadCompany} onChange={(event) => setLeadCompany(event.target.value)} />
            <select className="input" value={leadGoal} onChange={(event) => setLeadGoal(event.target.value)}>
              <option>Lead conversion</option>
              <option>Customer support automation</option>
              <option>HR screening automation</option>
            </select>
            <button type="submit" className="btn-brand w-full px-5 py-3" disabled={leadLoading}>
              {leadLoading ? "Submitting..." : "Request Setup Call"}
            </button>
            {leadStatus ? <p className="rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{leadStatus}</p> : null}
            {leadError ? <p className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{leadError}</p> : null}
          </form>
        </section>

        <AIOperationsInsights />
      </main>
    </div>
  );
}


