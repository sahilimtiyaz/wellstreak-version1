"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState } from "react";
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

const trustIndustries = ["Real Estate", "Agencies", "SaaS", "Growth-Stage Businesses"];

const heroParticles = [
  { top: "14%", left: "16%", duration: "13s", delay: "0s" },
  { top: "24%", left: "74%", duration: "15s", delay: "1.8s" },
  { top: "36%", left: "28%", duration: "12.4s", delay: "0.9s" },
  { top: "44%", left: "84%", duration: "14.6s", delay: "2.1s" },
  { top: "58%", left: "10%", duration: "15.8s", delay: "0.5s" },
  { top: "66%", left: "62%", duration: "13.6s", delay: "1.4s" },
  { top: "78%", left: "34%", duration: "12.8s", delay: "2.6s" },
  { top: "82%", left: "78%", duration: "16.4s", delay: "0.2s" },
];

const operatingSystemBlocks = [
  {
    title: "Revenue Intelligence Layer",
    body: "Consolidates lead flow, conversion, and leakage signals into one operating view so teams can prioritize high-impact actions and protect monthly revenue outcomes.",
  },
  {
    title: "Operational Efficiency Layer",
    body: "Maps response time, follow-up discipline, and process bottlenecks across customer-facing workflows to reduce avoidable delays and execution drift.",
  },
  {
    title: "Workforce Automation Layer",
    body: "Deploys structured AI employees across Sales, Support, and HR with role boundaries, operating rules, and measurable outcomes instead of unbounded chat behavior.",
  },
  {
    title: "Risk & Retention Monitoring Layer",
    body: "Tracks churn drivers, unresolved service patterns, and compliance risk indicators so leadership can intervene early and stabilize growth performance.",
  },
];

const commandCenterMetrics = [
  { label: "Revenue Stability Index", value: "84 / 100", status: "Stable" },
  { label: "Conversion Performance", value: "+12.6%", status: "Improving" },
  { label: "Follow-up Compliance", value: "91%", status: "Controlled" },
  { label: "Operational Risk Score", value: "27 / 100", status: "Low Risk" },
  { label: "Growth Efficiency Score", value: "78 / 100", status: "Strong" },
];

const growthBusinessVerticals = ["Real Estate", "SaaS", "Agencies", "Education", "Service Businesses"];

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
  const [storylineVisible, setStorylineVisible] = useState(false);
  const [calculatorVisible, setCalculatorVisible] = useState(false);
  const [pulseHovered, setPulseHovered] = useState(false);
  const [pulseMetrics, setPulseMetrics] = useState({ sales: 1.1, support: 97, hr: 52 });
  const [hasPlayedPulseCount, setHasPlayedPulseCount] = useState(false);
  const storylineRef = useRef<HTMLElement | null>(null);
  const calculatorRef = useRef<HTMLDivElement | null>(null);
  const heroVisualRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    const updateProgress = () => {
      if (!scrollProgressRef.current) {
        return;
      }
      const documentHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = documentHeight > 0 ? window.scrollY / documentHeight : 0;
      const safeRatio = Math.min(1, Math.max(0, ratio));
      scrollProgressRef.current.style.transform = `scaleX(${safeRatio})`;
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === storylineRef.current && entry.isIntersecting) {
            setStorylineVisible(true);
          }
          if (entry.target === calculatorRef.current && entry.isIntersecting) {
            setCalculatorVisible(true);
          }
        }
      },
      { threshold: 0.22 },
    );

    if (storylineRef.current) {
      observer.observe(storylineRef.current);
    }
    if (calculatorRef.current) {
      observer.observe(calculatorRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const handleHeroParallaxMove = (clientX: number, clientY: number) => {
    if (!heroVisualRef.current) {
      return;
    }

    const bounds = heroVisualRef.current.getBoundingClientRect();
    const normalizedX = ((clientX - bounds.left) / bounds.width - 0.5) * 2;
    const normalizedY = ((clientY - bounds.top) / bounds.height - 0.5) * 2;
    const shiftX = Math.max(-5, Math.min(5, normalizedX * 5));
    const shiftY = Math.max(-5, Math.min(5, normalizedY * 5));
    heroVisualRef.current.style.setProperty("--hero-parallax-x", `${shiftX.toFixed(2)}px`);
    heroVisualRef.current.style.setProperty("--hero-parallax-y", `${shiftY.toFixed(2)}px`);
  };

  const resetHeroParallax = () => {
    if (!heroVisualRef.current) {
      return;
    }
    heroVisualRef.current.style.setProperty("--hero-parallax-x", "0px");
    heroVisualRef.current.style.setProperty("--hero-parallax-y", "0px");
  };

  const triggerPulseMetricCount = () => {
    if (hasPlayedPulseCount) {
      return;
    }

    setHasPlayedPulseCount(true);
    setPulseMetrics({ sales: 0, support: 0, hr: 0 });
    const startedAt = performance.now();
    const durationMs = 820;

    const animate = (now: number) => {
      const progress = Math.min((now - startedAt) / durationMs, 1);
      const eased = 1 - (1 - progress) ** 3;
      setPulseMetrics({
        sales: 1.1 * eased,
        support: 97 * eased,
        hr: 52 * eased,
      });

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  };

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
      <div className="scroll-progress-shell" aria-hidden>
        <div ref={scrollProgressRef} className="scroll-progress-bar" />
      </div>
      <SiteHeader />
      <main className="relative mx-auto w-full max-w-7xl px-4 pb-20 pt-6 sm:px-6 sm:pb-24 sm:pt-10">
        <section className="hero-command relative grid items-center gap-8 lg:grid-cols-2">
          <div className="command-core-badge">
            <span className="command-core-dot" />
            AI Command Core Active
          </div>
          <div className="animate-rise">
            <p className="inline-flex rounded-full border border-cyan-300/30 bg-cyan-500/8 px-3 py-1 text-[10px] font-semibold tracking-[0.14em] text-cyan-100/85 sm:text-xs">
              BUSINESS PERFORMANCE OPERATING SYSTEM
            </p>
            <p className="mt-2 inline-flex rounded-full border border-cyan-300/40 bg-cyan-500/10 px-3 py-1 text-[10px] font-semibold tracking-[0.18em] text-cyan-200 sm:text-xs sm:tracking-[0.2em]">
              WELL STREAK AI WORKFORCE
            </p>
            <h1 className="mt-5 font-[var(--font-space-grotesk)] text-3xl font-bold leading-[1.04] sm:text-5xl md:text-6xl">
              Build a 24/7 AI Workforce
              <br />
              That Runs Your Revenue Engine
            </h1>
            <p className="mt-6 max-w-xl text-base muted sm:text-lg">
              WellStreak AI transforms operational chaos into structured digital employees that qualify leads, streamline
              hiring, optimize follow-ups, and reduce inefficiencies without increasing payroll.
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

          <div
            ref={heroVisualRef}
            className="hero-visual relative h-[320px] w-full overflow-hidden sm:h-[420px]"
            onMouseMove={(event) => handleHeroParallaxMove(event.clientX, event.clientY)}
            onMouseLeave={resetHeroParallax}
          >
            <div className="hero-grid hero-depth-layer hero-depth-grid" />
            <div className="hero-depth-layer hero-depth-glow" />
            <div className="hero-particles" aria-hidden>
              {heroParticles.map((particle, index) => (
                <span
                  key={`${particle.left}-${particle.top}-${index}`}
                  className="hero-particle"
                  style={{
                    left: particle.left,
                    top: particle.top,
                    animationDelay: particle.delay,
                    animationDuration: particle.duration,
                  }}
                />
              ))}
            </div>
            <div className="orb orb-a hero-depth-layer hero-depth-orb-a left-[8%] top-[10%] h-28 w-28" />
            <div className="orb orb-b hero-depth-layer hero-depth-orb-b left-[72%] top-[58%] h-24 w-24" />
            <div className="orbit-ring hero-depth-layer absolute left-1/2 top-1/2 h-[240px] w-[240px] -translate-x-1/2 -translate-y-1/2 sm:h-[300px] sm:w-[300px]" />
            <div className="pulse-node-network" aria-hidden>
              <svg viewBox="0 0 320 240" className="pulse-node-network-svg">
                <line x1="74" y1="74" x2="246" y2="96" />
                <line x1="246" y1="96" x2="160" y2="186" />
                <line x1="160" y1="186" x2="74" y2="74" />
                <circle cx="74" cy="74" r="8" />
                <circle cx="246" cy="96" r="8" />
                <circle cx="160" cy="186" r="8" />
                <text x="46" y="58">Sales AI</text>
                <text x="214" y="80">Support AI</text>
                <text x="142" y="214">HR AI</text>
              </svg>
            </div>

            <article
              className={`illustration-3d glass-card pulse-card absolute left-1/2 top-1/2 w-[92%] -translate-x-1/2 -translate-y-1/2 p-4 sm:w-[88%] sm:p-6 ${pulseHovered ? "is-hovered" : ""}`}
              onMouseEnter={() => {
                setPulseHovered(true);
                triggerPulseMetricCount();
              }}
              onMouseLeave={() => setPulseHovered(false)}
            >
              <p className="text-[10px] font-semibold tracking-[0.16em] text-cyan-200 sm:text-xs sm:tracking-[0.18em]">REALTIME COMMAND CORE</p>
              <h3 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">AI Workforce Pulse</h3>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="holo-panel rounded-xl p-3">
                  <p className="text-xs muted">Sales AI</p>
                  <p className="pulse-metric mt-1 text-lg font-bold sm:text-xl">{pulseMetrics.sales.toFixed(1)}s avg reply</p>
                </div>
                <div className="holo-panel rounded-xl p-3">
                  <p className="text-xs muted">Support AI</p>
                  <p className="pulse-metric mt-1 text-lg font-bold sm:text-xl">{Math.round(pulseMetrics.support)}% issue triage</p>
                </div>
                <div className="holo-panel rounded-xl p-3">
                  <p className="text-xs muted">HR AI</p>
                  <p className="pulse-metric mt-1 text-lg font-bold sm:text-xl">{Math.round(pulseMetrics.hr)} candidates screened</p>
                </div>
                <div className="holo-panel rounded-xl p-3">
                  <p className="text-xs muted">Channels</p>
                  <p className="mt-1 text-lg font-bold sm:text-xl">Web + Social APIs</p>
                </div>
              </div>
            </article>
          </div>
        </section>

        <section className="hero-trust-strip mt-7 overflow-hidden rounded-xl border border-cyan-300/20 bg-[#0b152d]/56 px-3 py-2">
          <p className="hero-trust-copy text-[11px] font-medium tracking-[0.08em] text-cyan-100/88 sm:text-xs">
            Designed for Real Estate, Agencies, SaaS & Growth-Stage Businesses
          </p>
          <div className="hero-trust-marquee mt-2" aria-hidden>
            <div className="hero-trust-track">
              {trustIndustries.concat(trustIndustries).map((industry, index) => (
                <span key={`${industry}-${index}`} className="hero-trust-chip">
                  {industry}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section
          ref={storylineRef}
          className={`hero-storyline mt-12 rounded-xl border border-blue-300/20 bg-[#0a1530]/58 px-4 py-4 text-center sm:px-6 ${storylineVisible ? "is-visible" : ""}`}
        >
          <p className="text-sm font-medium text-cyan-100/84 sm:text-base">
            Most growth-stage businesses unknowingly lose 12-28% revenue monthly.
          </p>
        </section>

        <div ref={calculatorRef} className={`calculator-stage ${calculatorVisible ? "is-visible" : ""}`}>
          <RevenueLeakageCalculator />
        </div>

        <section className="mt-16">
          <article className="glass-card p-6 sm:p-8">
            <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">BUSINESS PERFORMANCE OS</p>
            <h2 className="mt-3 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">
              How WellStreak Becomes Your Business Operating System
            </h2>
            <p className="mt-4 max-w-4xl text-sm muted sm:text-base">
              WellStreak AI acts as the operational control layer between your marketing, sales, support, and hiring systems
              identifying inefficiencies, quantifying revenue impact, and executing structured AI workflows to improve
              performance.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {operatingSystemBlocks.map((block) => (
                <article key={block.title} className="glass-card-soft rounded-xl p-4">
                  <h3 className="font-[var(--font-space-grotesk)] text-lg font-bold">{block.title}</h3>
                  <p className="mt-2 text-sm muted">{block.body}</p>
                </article>
              ))}
            </div>
          </article>
        </section>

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

        <section className="mt-20">
          <article className="glass-card p-6 sm:p-8">
            <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">PERFORMANCE COMMAND CENTER</p>
            <h2 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Your Business Command Center</h2>
            <p className="mt-3 text-sm muted sm:text-base">
              A unified performance layer to monitor execution quality, conversion consistency, and operational risk in one place.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {commandCenterMetrics.map((metric) => (
                <article key={metric.label} className="holo-panel rounded-xl p-3">
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-white/70">{metric.label}</p>
                  <p className="mt-1 text-lg font-bold text-white">{metric.value}</p>
                  <p className="mt-1 text-xs text-cyan-200">{metric.status}</p>
                </article>
              ))}
            </div>
          </article>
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

        <section className="mt-16">
          <article className="glass-card p-6 sm:p-8">
            <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">BUSINESS PERFORMANCE OS</p>
            <h2 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">
              Built for Growth-Stage Businesses
            </h2>
            <p className="mt-3 max-w-3xl text-sm muted sm:text-base">
              WellStreak is a structured operational intelligence platform designed for teams that need measurable execution
              across revenue, hiring, support, and retention workflows.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {growthBusinessVerticals.map((vertical) => (
                <span
                  key={vertical}
                  className="rounded-full border border-cyan-300/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold tracking-[0.08em] text-cyan-100"
                >
                  {vertical}
                </span>
              ))}
            </div>
          </article>
        </section>

        <AIOperationsInsights />
      </main>
    </div>
  );
}


