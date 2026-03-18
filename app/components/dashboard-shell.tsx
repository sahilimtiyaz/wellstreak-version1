"use client";

import { Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { buildClientScopeHeaders, loadClientCompanyContext, type ClientCompanyContext } from "@/lib/client-context";
import { SiteHeader } from "@/app/components/site-header";

type DashboardShellProps = {
  title: string;
  description: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
};

type CountdownPayload = {
  mode: "trial" | "active";
  status: string;
  trialEndsAt: string | null;
  trialSecondsRemaining: number | null;
  trialDaysRemaining?: number | null;
  trialEligible?: boolean;
  trialUsed?: boolean;
  nextBillingAt: string | null;
  nextBillingSecondsRemaining: number | null;
};

type TourStep = {
  key: string;
  title: string;
  description: string;
  valueNote: string;
  href: string;
};

const navItems = [
  { href: "/dashboard/command-center", label: "Command Center" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/chat", label: "AI Chat" },
  { href: "/dashboard/agents/new", label: "Hire Employee" },
  { href: "/dashboard/agents/train", label: "Train Employee" },
  { href: "/dashboard/automation", label: "Workflow Automation" },
  { href: "/dashboard/inbox", label: "Inbox" },
  { href: "/dashboard/contacts", label: "Contacts" },
  { href: "/dashboard/integrations", label: "Integrations" },
  { href: "/dashboard/analytics", label: "Performance Insights" },
  { href: "/dashboard/reports", label: "Business Reports" },
  { href: "/dashboard/ai-intelligence", label: "AI Intelligence" },
  { href: "/dashboard/billing", label: "Billing" },
  { href: "/dashboard/settings", label: "Settings" },
  { href: "/dashboard/referrals", label: "Referrals" },
];

const TOUR_STEPS: TourStep[] = [
  {
    key: "command-center",
    title: "Business Command Center",
    description:
      "Use executive-level intelligence to monitor opportunities, AI performance, and daily strategic recommendations.",
    valueNote: "Start here for top-level operating visibility across sales, support, and growth.",
    href: "/dashboard/command-center",
  },
  {
    key: "overview",
    title: "Workspace Dashboard",
    description:
      "Monitor active AI employees, live conversations, conversion quality, and operational health from one control surface.",
    valueNote: "Use this every morning to track real-time business momentum.",
    href: "/dashboard",
  },
  {
    key: "hire",
    title: "Hire Role-Based AI Employees",
    description:
      "Create Sales, Support, HR, or Custom AI staff with role identity, tone controls, and channel assignment.",
    valueNote: "Each hire expands response capacity without adding headcount.",
    href: "/dashboard/agents/new",
  },
  {
    key: "train",
    title: "Train With Business Intelligence",
    description:
      "Inject company knowledge, FAQs, manager instructions, and behavior rules so responses match your exact business standards.",
    valueNote: "Better training directly improves conversion and customer trust.",
    href: "/dashboard/agents/train",
  },
  {
    key: "automation",
    title: "Build Workflow Automation",
    description:
      "Configure trigger-condition-action workflows with AI decision nodes so repetitive operations run automatically.",
    valueNote: "Automation ensures consistent execution across every lead and support interaction.",
    href: "/dashboard/automation",
  },
  {
    key: "inbox",
    title: "Run Omnichannel Inbox",
    description:
      "Manage WhatsApp, Instagram, Facebook, Telegram, and webchat conversations in one unified command center.",
    valueNote: "Use AI mode controls and human takeover when risk or escalation appears.",
    href: "/dashboard/inbox",
  },
  {
    key: "contacts",
    title: "Track Contact Intelligence",
    description:
      "Review customer profile, tags, lead score, purchase intent, and interaction memory across every channel.",
    valueNote: "Better contact intelligence directly improves conversion probability.",
    href: "/dashboard/contacts",
  },
  {
    key: "integrations",
    title: "Connect Real Channels",
    description:
      "Connect webchat and social platforms, validate tokens, and route conversations to the right AI employee automatically.",
    valueNote: "One integration layer, multiple customer touchpoints.",
    href: "/dashboard/integrations",
  },
  {
    key: "analytics",
    title: "Track Performance Signals",
    description:
      "Measure response quality, conversion outcomes, and workload efficiency across every AI role and channel.",
    valueNote: "This is where you optimize team behavior with data, not guesswork.",
    href: "/dashboard/analytics",
  },
  {
    key: "reports",
    title: "Generate Business Reports",
    description:
      "Export stakeholder-ready reports for operations reviews, leadership updates, and growth decisions.",
    valueNote: "Use exports to align teams and defend strategic decisions.",
    href: "/dashboard/reports",
  },
  {
    key: "ai-intelligence",
    title: "Activate AI Intelligence",
    description:
      "Review employee performance, learning events, and apply system-generated improvement suggestions.",
    valueNote: "This closes the loop between live conversations and continuous optimization.",
    href: "/dashboard/ai-intelligence",
  },
  {
    key: "billing",
    title: "Manage Billing and Trial",
    description:
      "Monitor trial countdown, plan status, invoices, and renewals to keep your AI workforce uninterrupted.",
    valueNote: "Upgrade before trial expiry to avoid platform lock.",
    href: "/dashboard/billing",
  },
  {
    key: "referrals",
    title: "Activate Referral Growth",
    description:
      "Share your unique referral link, track qualified conversions, and monitor earned commission transparently.",
    valueNote: "Turn customer advocacy into recurring growth.",
    href: "/dashboard/referrals",
  },
  {
    key: "settings",
    title: "Secure and Govern",
    description:
      "Control company profile, team permissions, and security posture for compliant and scalable operations.",
    valueNote: "Set governance once, scale safely across teams.",
    href: "/dashboard/settings",
  },
];

function formatClock(totalSeconds: number) {
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600)
    .toString()
    .padStart(2, "0");
  const minutes = Math.floor((totalSeconds % 3_600) / 60)
    .toString()
    .padStart(2, "0");
  const seconds = Math.floor(totalSeconds % 60)
    .toString()
    .padStart(2, "0");
  return `${days}d ${hours}:${minutes}:${seconds}`;
}

export function DashboardShell({ title, description, children, actions }: DashboardShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [context, setContext] = useState<ClientCompanyContext | null>(null);
  const [countdown, setCountdown] = useState<CountdownPayload | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [themeLight, setThemeLight] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [trialReminder, setTrialReminder] = useState<string | null>(null);

  useEffect(() => {
    const initial = localStorage.getItem("ws-theme");
    const isLight = initial === "light";
    setThemeLight(isLight);
    document.documentElement.classList.toggle("ws-light", isLight);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("ws-light", themeLight);
    localStorage.setItem("ws-theme", themeLight ? "light" : "dark");
  }, [themeLight]);

  useEffect(() => {
    if (!ready) {
      return;
    }
    const completed = localStorage.getItem("ws-tour-completed") === "1";
    if (completed) {
      setShowWelcome(false);
      setShowGuide(false);
      return;
    }

    const welcomeSeen = localStorage.getItem("ws-tour-welcome-seen") === "1";
    if (!welcomeSeen) {
      setShowWelcome(true);
      setShowGuide(false);
      return;
    }

    const storedRaw = localStorage.getItem("ws-tour-step");
    const storedStep = storedRaw ? Number.parseInt(storedRaw, 10) : 0;
    const currentPathStep = TOUR_STEPS.findIndex(
      (step) => pathname === step.href || pathname.startsWith(`${step.href}/`),
    );
    const resolvedStep =
      Number.isFinite(storedStep) && storedStep >= 0 && storedStep < TOUR_STEPS.length
        ? storedStep
        : Math.max(currentPathStep, 0);
    setShowWelcome(false);
    setTourStep(resolvedStep);
    setShowGuide(true);
  }, [ready]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileNavOpen) {
      document.body.style.removeProperty("overflow");
      return;
    }

    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.removeProperty("overflow");
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    if (!ready || !showGuide || showWelcome) {
      return;
    }
    const currentPathStep = TOUR_STEPS.findIndex(
      (step) => pathname === step.href || pathname.startsWith(`${step.href}/`),
    );
    if (currentPathStep >= 0 && currentPathStep !== tourStep) {
      setTourStep(currentPathStep);
      localStorage.setItem("ws-tour-step", String(currentPathStep));
    }
  }, [pathname, ready, showGuide, showWelcome, tourStep]);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const ctx = await loadClientCompanyContext({ forceRefresh: !ready });
      if (!active) {
        return;
      }
      if (!ctx) {
        router.replace("/login");
        return;
      }
      if (!ctx.emailVerified) {
        router.replace("/login?error=email_not_verified");
        return;
      }
      if (!ctx.companyId) {
        router.replace("/signup");
        return;
      }
      if (
        ctx.subscriptionStatus &&
        ["expired", "cancelled", "past_due"].includes(ctx.subscriptionStatus) &&
        !pathname.startsWith("/dashboard/billing")
      ) {
        router.replace("/dashboard/billing?subscription=inactive");
        return;
      }
      setContext(ctx);
      setReady(true);
    };

    void bootstrap();
    return () => {
      active = false;
    };
  }, [pathname, ready, router]);

  const headers = useMemo(() => {
    if (!context?.companyId) {
      return null;
    }
    return buildClientScopeHeaders(context);
  }, [context]);

  useEffect(() => {
    if (!headers) {
      return;
    }

    let active = true;

    const fetchCountdown = async () => {
      const response = await fetch("/api/subscriptions/countdown", { headers });
      if (!response.ok) {
        return;
      }
      const payload = (await response.json()) as { data: CountdownPayload };
      if (!active) {
        return;
      }
      setCountdown(payload.data);
    };

    void fetchCountdown();
    const interval = setInterval(() => {
      void fetchCountdown();
    }, 10_000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [headers]);

  useEffect(() => {
    if (!countdown) {
      return;
    }
    if (countdown.mode === "trial" && countdown.trialSecondsRemaining && countdown.trialSecondsRemaining > 0) {
      const interval = setInterval(() => {
        setCountdown((prev) => {
          if (!prev || prev.trialSecondsRemaining === null) {
            return prev;
          }
          return {
            ...prev,
            trialSecondsRemaining: Math.max(prev.trialSecondsRemaining - 1, 0),
          };
        });
      }, 1_000);
      return () => clearInterval(interval);
    }

    if (countdown.mode === "active" && countdown.nextBillingSecondsRemaining && countdown.nextBillingSecondsRemaining > 0) {
      const interval = setInterval(() => {
        setCountdown((prev) => {
          if (!prev || prev.nextBillingSecondsRemaining === null) {
            return prev;
          }
          return {
            ...prev,
            nextBillingSecondsRemaining: Math.max(prev.nextBillingSecondsRemaining - 1, 0),
          };
        });
      }, 1_000);
      return () => clearInterval(interval);
    }
  }, [countdown]);

  useEffect(() => {
    if (!countdown || !context?.companyId) {
      return;
    }

    if (countdown.mode !== "trial") {
      setTrialReminder(null);
      return;
    }

    const secondsLeft = countdown.trialSecondsRemaining ?? 0;
    const daysLeft = Math.max(0, Math.ceil(secondsLeft / 86_400));

    if (secondsLeft <= 0) {
      setTrialReminder("Your free trial has ended. Upgrade in Billing to keep the workspace active.");
      if (!pathname.startsWith("/dashboard/billing")) {
        router.replace("/dashboard/billing?trial=ended");
      }
      return;
    }

    if (daysLeft <= 3) {
      const message = `Trial reminder: ${daysLeft} day${daysLeft === 1 ? "" : "s"} left. Unlock Full AI Team in Billing to avoid interruption.`;
      setTrialReminder(message);

      const reminderKey = `ws-trial-reminder:${context.companyId}:${daysLeft}`;
      if (!localStorage.getItem(reminderKey)) {
        localStorage.setItem(reminderKey, new Date().toISOString());

        if (typeof window !== "undefined" && "Notification" in window) {
          if (Notification.permission === "granted") {
            new Notification("Well Streak Trial Reminder", { body: message });
          } else if (Notification.permission === "default") {
            void Notification.requestPermission().then((permission) => {
              if (permission === "granted") {
                new Notification("Well Streak Trial Reminder", { body: message });
              }
            });
          }
        }
      }
      return;
    }

    setTrialReminder(null);
  }, [countdown, context?.companyId, pathname, router]);

  const countdownText = useMemo(() => {
    if (!countdown) {
      return "Preparing your workspace clock...";
    }
    if (countdown.mode === "trial") {
      const seconds = countdown.trialSecondsRemaining ?? 0;
      if (seconds <= 0) {
        return "Trial ended. Open Billing to keep your AI workforce active.";
      }
      const daysLeft = Math.max(0, Math.ceil(seconds / 86_400));
      return `Trial: ${daysLeft} day${daysLeft === 1 ? "" : "s"} left (${formatClock(seconds)})`;
    }
    return `Next billing in ${formatClock(countdown.nextBillingSecondsRemaining ?? 0)}`;
  }, [countdown]);

  const currentTour = TOUR_STEPS[tourStep] ?? TOUR_STEPS[0];
  const isLastTourStep = tourStep >= TOUR_STEPS.length - 1;
  const tourProgress = ((tourStep + 1) / TOUR_STEPS.length) * 100;

  const skipTour = () => {
    localStorage.setItem("ws-tour-completed", "1");
    localStorage.removeItem("ws-tour-step");
    localStorage.setItem("ws-first-login-guide", "1");
    localStorage.setItem("ws-tour-welcome-seen", "1");
    setShowWelcome(false);
    setShowGuide(false);
  };

  const startTour = () => {
    localStorage.setItem("ws-tour-welcome-seen", "1");
    setShowWelcome(false);
    setShowGuide(true);

    const currentPathStep = TOUR_STEPS.findIndex(
      (step) => pathname === step.href || pathname.startsWith(`${step.href}/`),
    );
    const resolvedStep = currentPathStep >= 0 ? currentPathStep : 0;
    setTourStep(resolvedStep);
    localStorage.setItem("ws-tour-step", String(resolvedStep));
  };

  const goPrevTourStep = () => {
    const prev = Math.max(tourStep - 1, 0);
    setTourStep(prev);
    localStorage.setItem("ws-tour-step", String(prev));
    const target = TOUR_STEPS[prev]?.href;
    if (target && pathname !== target && !pathname.startsWith(`${target}/`)) {
      router.push(target);
    }
  };

  const goNextTourStep = () => {
    if (isLastTourStep) {
      skipTour();
      return;
    }
    const next = Math.min(tourStep + 1, TOUR_STEPS.length - 1);
    setTourStep(next);
    localStorage.setItem("ws-tour-step", String(next));
    const target = TOUR_STEPS[next]?.href;
    if (target && pathname !== target && !pathname.startsWith(`${target}/`)) {
      router.push(target);
    }
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <div className="mx-auto flex w-full max-w-[1440px] gap-4 px-4 pb-10 pt-6 sm:px-6">
        <aside
          className={`glass-card hidden h-[calc(100vh-140px)] shrink-0 overflow-hidden md:block ${
            collapsed ? "w-[84px]" : "w-[260px]"
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-3">
            {!collapsed ? <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">WORKSPACE</p> : null}
            <button
              type="button"
              className="btn-ghost px-2 py-1 text-xs"
              onClick={() => setCollapsed((prev) => !prev)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
            </button>
          </div>
          <nav className="space-y-1 px-2 py-3">
            {navItems.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`block rounded-lg px-3 py-2 text-sm transition ${
                    active
                      ? "bg-[rgba(30,167,255,0.24)] text-white shadow-[0_0_16px_rgba(79,209,255,0.2)]"
                      : "text-white/75 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {collapsed ? item.label[0] : item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 flex-1">
          <section className="glass-card animate-rise p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">ENTERPRISE COMMAND</p>
                <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">{title}</h1>
                <p className="mt-2 max-w-3xl text-sm muted sm:text-base">{description}</p>
                <div className="mt-3 inline-flex rounded-full border border-cyan-300/35 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-100">
                  {countdownText}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn-ghost px-3 py-2 text-xs font-semibold md:hidden"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="Open dashboard navigation"
                >
                  <PanelLeftOpen size={16} />
                </button>
                <button
                  type="button"
                  className="btn-ghost px-3 py-2 text-xs font-semibold"
                  onClick={() => setThemeLight((prev) => !prev)}
                >
                  {themeLight ? <Moon size={14} /> : <Sun size={14} />}
                </button>
                {actions}
              </div>
            </div>

            {trialReminder ? (
              <div className="mt-3 rounded-xl border border-amber-300/45 bg-amber-500/10 px-3 py-2 text-xs text-amber-100 sm:text-sm">
                <p>{trialReminder}</p>
                <Link href="/dashboard/billing" className="mt-1 inline-block font-semibold text-amber-200 hover:text-white">
                  Open Billing
                </Link>
              </div>
            ) : null}
          </section>

          {!ready ? (
            <section className="mt-4 grid gap-4 lg:grid-cols-3">
              <div className="glass-card h-36 animate-pulse" />
              <div className="glass-card h-36 animate-pulse" />
              <div className="glass-card h-36 animate-pulse" />
            </section>
          ) : (
            <section className="mt-4 animate-rise-delayed">{children}</section>
          )}
        </div>
      </div>

      {showWelcome ? (
        <aside className="pointer-events-auto fixed inset-0 z-50 grid place-items-center bg-[#060b18]/72 px-4 backdrop-blur-sm">
          <div className="glass-card w-[min(620px,95vw)] p-5 sm:p-7">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-cyan-200">WELCOME TO WELL STREAK AI</p>
            <h3 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">
              {`Welcome${context?.fullName ? `, ${context.fullName.split(" ")[0]}` : ""}. Your AI workforce is ready.`}
            </h3>
            <p className="mt-3 text-sm muted sm:text-base">
              Your AI workforce is ready. Get started in 4 simple steps: Hire - Train - Connect - Go Live.
              AI operates only within your business context. Take a guided tour to launch faster with confidence.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className="btn-brand px-4 py-2 text-sm font-semibold" onClick={() => void startTour()}>
                Start Guided Tour
              </button>
              <button type="button" className="btn-ghost px-4 py-2 text-sm font-semibold" onClick={() => void skipTour()}>
                Skip for Now
              </button>
            </div>
          </div>
        </aside>
      ) : null}

      {mobileNavOpen ? (
        <aside
          className="fixed inset-0 z-[70] bg-[#040913]/72 md:hidden"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setMobileNavOpen(false);
            }
          }}
        >
          <div className="absolute inset-y-0 left-0 flex w-[min(300px,82vw)] flex-col border-r border-white/10 bg-[linear-gradient(180deg,rgba(7,15,34,0.98),rgba(4,10,23,0.98))] shadow-[0_24px_80px_rgba(2,8,22,0.66)] backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.18em] text-cyan-200">WORKSPACE MENU</p>
                <p className="mt-1 font-[var(--font-space-grotesk)] text-lg font-bold text-white">
                  Well Streak AI
                </p>
              </div>
              <button
                type="button"
                className="btn-ghost px-3 py-2 text-xs font-semibold"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close dashboard navigation"
              >
                <PanelLeftClose size={16} />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
              {navItems.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`block rounded-lg px-3 py-2.5 text-sm transition ${
                      active
                        ? "bg-[rgba(30,167,255,0.24)] text-white shadow-[0_0_16px_rgba(79,209,255,0.2)]"
                        : "text-white/75 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>
      ) : null}

      {showGuide ? (
        <aside className="pointer-events-auto fixed right-4 top-[96px] z-40 w-[min(420px,94vw)]">
          <div className="glass-card p-4">
            <p className="text-[10px] font-semibold tracking-[0.16em] text-cyan-200">PRODUCT TOUR</p>
            <h3 className="mt-1 font-[var(--font-space-grotesk)] text-lg font-bold">{currentTour.title}</h3>
            <p className="mt-1 text-sm muted">{currentTour.description}</p>
            <p className="mt-2 text-xs text-cyan-100/90">{currentTour.valueNote}</p>
            <p className="mt-2 text-[11px] text-cyan-100/85">
              Step {tourStep + 1} of {TOUR_STEPS.length}
            </p>
            <div className="mt-2 h-1.5 rounded-full bg-white/10">
              <div
                className="h-1.5 rounded-full bg-gradient-to-r from-[#1EA7FF] to-[#4FD1FF]"
                style={{ width: `${tourProgress}%`, transition: "width 260ms ease" }}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-ghost px-3 py-2 text-xs font-semibold"
                onClick={() => void goPrevTourStep()}
                disabled={tourStep === 0}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-ghost px-3 py-2 text-xs font-semibold"
                onClick={() => router.push(currentTour.href)}
              >
                Open Module
              </button>
              <button type="button" className="btn-brand px-3 py-2 text-xs font-semibold" onClick={() => void goNextTourStep()}>
                {isLastTourStep ? "Finish Tour" : "Next"}
              </button>
              <button type="button" className="btn-ghost px-3 py-2 text-xs font-semibold" onClick={() => void skipTour()}>
                Skip
              </button>
            </div>
          </div>
        </aside>
      ) : null}
    </div>
  );
}


