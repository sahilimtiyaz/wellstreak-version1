"use client";

import { Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { loadClientCompanyContext, type ClientCompanyContext } from "@/lib/client-context";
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
  href: string;
};

const navItems = [
  { href: "/dashboard", label: "Overview" },
  { href: "/dashboard/agents/new", label: "Hire Employee" },
  { href: "/dashboard/agents/train", label: "Train Employee" },
  { href: "/dashboard/integrations", label: "Integrations" },
  { href: "/dashboard/referrals", label: "Referrals" },
  { href: "/dashboard/analytics", label: "Analytics" },
  { href: "/dashboard/billing", label: "Billing" },
  { href: "/dashboard/reports", label: "Reports" },
  { href: "/dashboard/settings", label: "Settings" },
];

const TOUR_STEPS: TourStep[] = [
  {
    key: "overview",
    title: "Overview Command Center",
    description:
      "Track active AI employees, live conversations, conversion health, and operating metrics in one enterprise dashboard.",
    href: "/dashboard",
  },
  {
    key: "hire",
    title: "Hire AI Employee",
    description:
      "Create a role-based AI employee, define name and tone, assign channels, and activate production-ready routing.",
    href: "/dashboard/agents/new",
  },
  {
    key: "train",
    title: "Train Employee",
    description:
      "Upload company knowledge, FAQs, and manager instructions so each AI employee responds with your exact business context.",
    href: "/dashboard/agents/train",
  },
  {
    key: "integrations",
    title: "Integrations",
    description:
      "Connect webchat and social channels, validate tokens, and control platform-level delivery from one screen.",
    href: "/dashboard/integrations",
  },
  {
    key: "analytics",
    title: "Analytics",
    description:
      "Measure response quality, conversion outcomes, and operational efficiency across every AI employee and channel.",
    href: "/dashboard/analytics",
  },
  {
    key: "reports",
    title: "Reports and Export",
    description:
      "Generate business-ready performance exports for operations reviews, leadership updates, and growth decisions.",
    href: "/dashboard/reports",
  },
  {
    key: "billing",
    title: "Billing and Subscription",
    description:
      "Monitor trial countdown, plan status, invoices, and renewals so workspace access remains uninterrupted.",
    href: "/dashboard/billing",
  },
  {
    key: "referrals",
    title: "Referral Revenue",
    description:
      "Manage unique referral links, track payouts, and view qualified conversions with full transparency.",
    href: "/dashboard/referrals",
  },
  {
    key: "settings",
    title: "Settings and Security",
    description:
      "Control company profile, team access, security preferences, and account governance for compliant scale.",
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
  const [ready, setReady] = useState(false);
  const [themeLight, setThemeLight] = useState(false);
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
    setTourStep(resolvedStep);
    setShowGuide(true);
  }, [ready]);

  useEffect(() => {
    if (!ready || !showGuide) {
      return;
    }
    const currentPathStep = TOUR_STEPS.findIndex(
      (step) => pathname === step.href || pathname.startsWith(`${step.href}/`),
    );
    if (currentPathStep >= 0 && currentPathStep !== tourStep) {
      setTourStep(currentPathStep);
      localStorage.setItem("ws-tour-step", String(currentPathStep));
    }
  }, [pathname, ready, showGuide, tourStep]);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const ctx = await loadClientCompanyContext();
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
  }, [pathname, router]);

  const headers = useMemo(() => {
    if (!context?.companyId) {
      return null;
    }
    return {
      "x-company-id": context.companyId,
      "x-user-id": context.userId,
    };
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
      const message = `Trial reminder: ${daysLeft} day${daysLeft === 1 ? "" : "s"} left. Upgrade in Billing to avoid interruption.`;
      setTrialReminder(message);

      const reminderKey = `ws-trial-reminder:${context.companyId}:${daysLeft}`;
      if (!localStorage.getItem(reminderKey)) {
        localStorage.setItem(reminderKey, new Date().toISOString());

        if (typeof window !== "undefined" && "Notification" in window) {
          if (Notification.permission === "granted") {
            new Notification("WellStreak Trial Reminder", { body: message });
          } else if (Notification.permission === "default") {
            void Notification.requestPermission().then((permission) => {
              if (permission === "granted") {
                new Notification("WellStreak Trial Reminder", { body: message });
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
      return "Loading subscription clock...";
    }
    if (countdown.mode === "trial") {
      const seconds = countdown.trialSecondsRemaining ?? 0;
      if (seconds <= 0) {
        return "Trial ended. Open Billing to continue.";
      }
      const daysLeft = Math.max(0, Math.ceil(seconds / 86_400));
      return `Trial: ${daysLeft} day${daysLeft === 1 ? "" : "s"} left (${formatClock(seconds)})`;
    }
    return `Next billing in ${formatClock(countdown.nextBillingSecondsRemaining ?? 0)}`;
  }, [countdown]);

  const currentTour = TOUR_STEPS[tourStep] ?? TOUR_STEPS[0];
  const isLastTourStep = tourStep >= TOUR_STEPS.length - 1;

  const skipTour = () => {
    localStorage.setItem("ws-tour-completed", "1");
    localStorage.removeItem("ws-tour-step");
    localStorage.setItem("ws-first-login-guide", "1");
    setShowGuide(false);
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

      {showGuide ? (
        <aside className="pointer-events-auto fixed bottom-4 right-4 z-40 w-[min(360px,92vw)]">
          <div className="glass-card p-4">
            <p className="text-[10px] font-semibold tracking-[0.16em] text-cyan-200">PRODUCT TOUR</p>
            <h3 className="mt-1 font-[var(--font-space-grotesk)] text-lg font-bold">{currentTour.title}</h3>
            <p className="mt-1 text-sm muted">{currentTour.description}</p>
            <p className="mt-2 text-[11px] text-cyan-100/85">
              Step {tourStep + 1} of {TOUR_STEPS.length}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-ghost px-3 py-2 text-xs font-semibold"
                onClick={() => void goPrevTourStep()}
                disabled={tourStep === 0}
              >
                Previous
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
