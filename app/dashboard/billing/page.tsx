"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";
import { PLAN_CONFIG } from "@/lib/constants";
import { formatPrice, inferCurrency } from "@/lib/currency";
import type { PlanType } from "@/lib/types";

type BillingHistoryPayload = {
  subscriptions: Array<{
    id: string;
    plan_type: string;
    status: string;
    amount_paid: number;
    currency: string;
    started_at: string | null;
    ends_at: string | null;
    trial_ends_at?: string | null;
    next_billing_at: string | null;
    created_at: string;
  }>;
  invoices: Array<{
    id: string;
    invoice_no: string;
    amount: number;
    currency: string;
    status: string;
    issued_at: string;
    created_at: string;
  }>;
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

type PlatformFeatureFlags = {
  paymentTempMode?: boolean;
};

const monthlyPlans: PlanType[] = ["single_monthly", "team_monthly"];
const yearlyPlans: PlanType[] = ["single_yearly", "team_yearly"];

function statusTone(status: string) {
  if (status === "active") {
    return "border-emerald-400/45 bg-emerald-500/10 text-emerald-200";
  }
  if (status === "trial" || status === "pending") {
    return "border-cyan-300/40 bg-cyan-500/10 text-cyan-100";
  }
  return "border-red-400/45 bg-red-500/10 text-red-200";
}

function toDaysLeft(totalSeconds: number | null) {
  if (totalSeconds === null) {
    return null;
  }
  return Math.max(0, Math.ceil(totalSeconds / 86_400));
}

export default function BillingPage() {
  const router = useRouter();
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [history, setHistory] = useState<BillingHistoryPayload | null>(null);
  const [countdown, setCountdown] = useState<CountdownPayload | null>(null);
  const [billingMode, setBillingMode] = useState<"monthly" | "yearly">("monthly");
  const [loading, setLoading] = useState(true);
  const [loadingPlan, setLoadingPlan] = useState<PlanType | null>(null);
  const [startingTrial, setStartingTrial] = useState(false);
  const [razorpayReady, setRazorpayReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentTempMode, setPaymentTempMode] = useState(false);
  const [showPaymentUpdateModal, setShowPaymentUpdateModal] = useState(false);

  const paymentHelpUrl =
    "https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20want%20to%20activate%20a%20plan%20immediately.";

  const plans = billingMode === "monthly" ? monthlyPlans : yearlyPlans;
  const currency = inferCurrency("IN");
  const mappedPlans = useMemo(
    () =>
      plans.map((plan) => ({
        id: plan,
        label: PLAN_CONFIG[plan].label,
        displayPrice: formatPrice({ amountInInr: PLAN_CONFIG[plan].amountInInr, currency }),
        amountInInr: PLAN_CONFIG[plan].amountInInr,
      })),
    [currency, plans],
  );

  const latestSubscription = history?.subscriptions?.[0] ?? null;
  const trialDaysLeft =
    countdown?.trialDaysRemaining ??
    toDaysLeft(countdown?.trialSecondsRemaining ?? null);
  const trialUsed =
    countdown?.trialUsed ??
    Boolean(
      history?.subscriptions?.some(
        (item) => item.status === "trial" || item.status === "expired" || item.plan_type === "trial" || item.trial_ends_at,
      ),
    );
  const trialEligible = countdown?.trialEligible ?? !trialUsed;

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      const ctx = await loadClientCompanyContext();
      if (!active) {
        return;
      }

      if (!ctx?.companyId) {
        setError("Workspace context not found. Complete signup first.");
        setLoading(false);
        return;
      }

      const nextHeaders = buildClientScopeHeaders(ctx);
      if (!nextHeaders) {
        setError("Session not ready. Retry login.");
        setLoading(false);
        return;
      }
      setHeaders(nextHeaders);
    };

    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!headers) {
      return;
    }

    let active = true;
    const fetchData = async () => {
      setLoading(true);
      const [historyRes, countdownRes] = await Promise.all([
        fetch("/api/billing/history", { headers }),
        fetch("/api/subscriptions/countdown", { headers }),
      ]);

      if (!active) {
        return;
      }

      if (!historyRes.ok || !countdownRes.ok) {
        setError("Something didn't go as expected. Please try again.");
        setLoading(false);
        return;
      }

      const historyPayload = (await historyRes.json()) as { data: BillingHistoryPayload };
      const countdownPayload = (await countdownRes.json()) as { data: CountdownPayload };
      setHistory(historyPayload.data);
      setCountdown(countdownPayload.data);
      setLoading(false);
    };

    void fetchData();
    const interval = setInterval(() => {
      void fetchData();
    }, 15_000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [headers]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const existing = window as Window & { Razorpay?: unknown };
    if (existing.Razorpay) {
      setRazorpayReady(true);
      return;
    }

    const scriptId = "razorpay-checkout-script";
    const priorScript = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (priorScript) {
      const onLoad = () => setRazorpayReady(true);
      priorScript.addEventListener("load", onLoad);
      return () => priorScript.removeEventListener("load", onLoad);
    }

    const script = document.createElement("script");
    script.id = scriptId;
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => setRazorpayReady(true);
    script.onerror = () => setError("Something didn't go as expected. Please try again.");
    document.body.appendChild(script);
  }, []);

  useEffect(() => {
    let active = true;
    const loadFlags = async () => {
      const response = await fetch("/api/platform/feature-flags", { cache: "no-store" });
      if (!response.ok) {
        return;
      }

      const payload = (await response.json().catch(() => null)) as { data?: PlatformFeatureFlags } | null;
      if (!active) {
        return;
      }
      setPaymentTempMode(Boolean(payload?.data?.paymentTempMode));
    };

    void loadFlags();
    return () => {
      active = false;
    };
  }, []);

  const startCheckout = async (planType: PlanType) => {
    if (paymentTempMode) {
      setShowPaymentUpdateModal(true);
      setError(null);
      return;
    }

    if (!headers) {
      return;
    }
    if (!razorpayReady) {
      setError("Checkout SDK is still loading. Retry in a moment.");
      return;
    }

    setLoadingPlan(planType);
    setError(null);

    const response = await fetch("/api/payments/create-order", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ planType }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as {
        error?: { message?: string; details?: unknown };
      };
      const detail =
        typeof payload.error?.details === "string"
          ? payload.error.details
          : payload.error?.details
            ? JSON.stringify(payload.error.details)
            : "";
      setError(
        [payload.error?.message ?? "Unable to create payment order.", detail]
          .filter(Boolean)
          .join(" "),
      );
      setLoadingPlan(null);
      return;
    }

    const payload = (await response.json().catch(() => null)) as {
      data?: {
        orderId?: string;
        amount?: number;
        currency?: string;
        key?: string;
      };
      error?: { message?: string };
    } | null;

    const orderId = payload?.data?.orderId;
    const key = payload?.data?.key;
    const amount = payload?.data?.amount;
    const currencyCode = payload?.data?.currency;

    if (!orderId || !key || !amount || !currencyCode) {
      setError("Checkout initialization failed. Missing order metadata.");
      setLoadingPlan(null);
      return;
    }

    if (typeof window === "undefined") {
      setError("Checkout can only run in browser context.");
      setLoadingPlan(null);
      return;
    }

    type RazorpayResponse = {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    };

    type RazorpayOptions = {
      key: string;
      amount: number;
      currency: string;
      name: string;
      description: string;
      order_id: string;
      prefill?: {
        name?: string;
        email?: string;
      };
      notes?: Record<string, string>;
      handler: (response: RazorpayResponse) => void;
      modal?: {
        ondismiss?: () => void;
      };
      theme?: {
        color?: string;
      };
    };

    const verifyPayment = async (response: RazorpayResponse) => {
      const verifyResponse = await fetch("/api/payments/verify", {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
        }),
      });

      if (!verifyResponse.ok) {
        const verifyPayload = (await verifyResponse.json().catch(() => ({}))) as {
          error?: { message?: string };
        };
        setError(verifyPayload.error?.message ?? "Payment verification failed.");
        setLoadingPlan(null);
        return;
      }

      router.push("/payment/succes");
    };

    const razorpayWindow = window as Window & {
      Razorpay?: new (options: RazorpayOptions) => { open: () => void };
    };

    if (!razorpayWindow.Razorpay) {
      setError("Razorpay SDK unavailable. Refresh page and retry.");
      setLoadingPlan(null);
      return;
    }

    const checkout = new razorpayWindow.Razorpay({
      key,
      amount,
      currency: currencyCode,
      name: "Well Streak AI",
      description: "Well Streak subscription",
      order_id: orderId,
      handler: (response) => {
        void verifyPayment(response);
      },
      notes: {
        companyId: headers["x-company-id"] ?? "",
      },
      modal: {
        ondismiss: () => {
          setLoadingPlan(null);
        },
      },
      theme: {
        color: "#1EA7FF",
      },
    });

    checkout.open();
  };

  const startTrial = async () => {
    if (!headers) {
      return;
    }

    setStartingTrial(true);
    setError(null);

    const response = await fetch("/api/subscriptions/start-trial", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
      setStartingTrial(false);
      return;
    }

    const payload = (await response.json()) as { data: CountdownPayload };
    setCountdown(payload.data);
    setStartingTrial(false);
  };

  return (
    <DashboardShell
      title="Billing & Subscription"
      description="Track trial status, days left, active plan, invoices, and upgrade actions from one place."
    >
      <section className="grid gap-4 md:grid-cols-3">
        <article className="glass-card p-5">
          <p className="text-xs font-semibold tracking-[0.14em] text-blue-300">CURRENT STATUS</p>
          {loading ? (
            <div className="mt-3 h-8 w-24 animate-pulse rounded-lg bg-white/10" />
          ) : (
            <div className={`mt-3 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${statusTone(countdown?.status ?? "trial")}`}>
              {(countdown?.status ?? "trial").toUpperCase()}
            </div>
          )}
          <p className="mt-3 text-sm muted">
            {countdown?.mode === "trial"
              ? "Your AI workforce trial is active. No card required."
              : "Subscription is in paid cycle mode."}
          </p>
        </article>

        <article className="glass-card p-5">
          <p className="text-xs font-semibold tracking-[0.14em] text-blue-300">DAYS LEFT</p>
          {loading ? (
            <div className="mt-3 h-8 w-24 animate-pulse rounded-lg bg-white/10" />
          ) : countdown?.mode === "trial" ? (
            <p className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold">
              {trialDaysLeft ?? 0}d
            </p>
          ) : (
            <p className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold">
              {toDaysLeft(countdown?.nextBillingSecondsRemaining ?? null) ?? 0}d
            </p>
          )}
          <p className="mt-2 text-xs muted">
            {countdown?.mode === "trial"
              ? "Your workspace countdown runs in real time."
              : "Days remaining until next billing."}
          </p>
        </article>

        <article className="glass-card p-5">
          <p className="text-xs font-semibold tracking-[0.14em] text-blue-300">CURRENT PLAN</p>
          {loading ? (
            <div className="mt-3 h-8 w-32 animate-pulse rounded-lg bg-white/10" />
          ) : (
            <p className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold">
              {latestSubscription?.plan_type ?? "trial"}
            </p>
          )}
          <p className="mt-2 text-sm muted">
            {latestSubscription?.status === "active"
              ? "Plan is active."
              : "Unlock Full AI Team any time from the plans below."}
          </p>
        </article>
      </section>

      <section className="mt-4 glass-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold tracking-[0.14em] text-blue-300">FREE TRIAL CONTROL</p>
            <h2 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold">7-Day Free Trial</h2>
            <p className="mt-2 text-sm muted">
              First-time signup only. No payment method required. After expiry, trial cannot be started again for the same workspace.
            </p>
          </div>
          {trialEligible ? (
            <button onClick={() => void startTrial()} disabled={startingTrial || loading} className="btn-brand px-4 py-2 text-sm">
              {startingTrial ? "Setting things up..." : "Activate AI Workforce"}
            </button>
          ) : (
            <div className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/75">
              Trial already used
            </div>
          )}
        </div>
      </section>

      <section className="mt-4 glass-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Unlock Full AI Team</h2>
          <div className="inline-flex rounded-xl border border-[#2f4672] bg-[#111f3c] p-1">
            <button
              onClick={() => setBillingMode("monthly")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold sm:text-sm ${billingMode === "monthly" ? "bg-blue-500/35 text-white" : "text-slate-300"}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingMode("yearly")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold sm:text-sm ${billingMode === "yearly" ? "bg-blue-500/35 text-white" : "text-slate-300"}`}
            >
              Yearly
            </button>
          </div>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {mappedPlans.map((plan) => (
            <article key={plan.id} className="glass-card-soft rounded-xl p-4">
              <h3 className="font-[var(--font-space-grotesk)] text-xl font-bold">{plan.label}</h3>
              <p className="mt-2 text-2xl font-bold">{plan.displayPrice}</p>
              <p className="text-xs muted">
                Secure checkout via Razorpay.
                {!razorpayReady ? " Loading checkout SDK..." : ""}
              </p>
              <button
                onClick={() => void startCheckout(plan.id)}
                disabled={loadingPlan === plan.id || !razorpayReady}
                className="btn-brand mt-4 w-full px-4 py-2 text-sm"
              >
                {loadingPlan === plan.id ? "Setting things up..." : razorpayReady ? "Activate AI Workforce" : "Preparing checkout..."}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-4 glass-card p-5 sm:p-6">
        <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Invoices</h2>
        <div className="mt-4 space-y-2">
          {(history?.invoices ?? []).length === 0 ? (
            <p className="text-sm muted">No billing records yet. Your AI workforce billing history will appear here.</p>
          ) : (
            (history?.invoices ?? []).slice(0, 12).map((invoice) => (
              <div key={invoice.id} className="glass-card-soft flex flex-col gap-2 rounded-xl p-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold">{invoice.invoice_no}</p>
                  <p className="text-xs muted">
                    {invoice.amount} {invoice.currency} | {invoice.status}
                  </p>
                </div>
                <a
                  href={`/api/billing/invoice/${invoice.id}`}
                  className="btn-ghost inline-flex justify-center px-3 py-2 text-xs font-semibold"
                >
                  Download PDF
                </a>
              </div>
            ))
          )}
        </div>
      </section>

      {error ? <p className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}

      {showPaymentUpdateModal ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#020814]/80 px-4">
          <article className="w-full max-w-lg rounded-2xl border border-white/20 bg-[#0d1a34]/95 p-5 shadow-[0_20px_80px_rgba(4,11,24,0.65)] sm:p-6">
            <h3 className="font-[var(--font-space-grotesk)] text-2xl font-bold text-white">Payment Gateway Update</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">
              Our payment infrastructure is currently being upgraded to support seamless transactions.
              <br />
              For instant activation, connect with our team directly.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={paymentHelpUrl} target="_blank" rel="noreferrer" className="btn-brand px-4 py-2 text-sm">
                Activate AI Workforce via WhatsApp
              </a>
              <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => setShowPaymentUpdateModal(false)}>
                Close
              </button>
            </div>
          </article>
        </div>
      ) : null}
    </DashboardShell>
  );
}
