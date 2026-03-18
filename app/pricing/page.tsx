"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/app/components/site-header";
import { PLAN_CONFIG } from "@/lib/constants";
import { formatPrice, inferCurrency } from "@/lib/currency";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";
import type { PlanType } from "@/lib/types";

type PlatformFeatureFlags = {
  paymentTempMode?: boolean;
};

const monthlyPlans: PlanType[] = ["single_monthly", "team_monthly"];
const yearlyPlans: PlanType[] = ["single_yearly", "team_yearly"];

export default function PricingPage() {
  const router = useRouter();
  const [billingMode, setBillingMode] = useState<"monthly" | "yearly">("monthly");
  const [loadingPlan, setLoadingPlan] = useState<PlanType | null>(null);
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
    [plans, currency],
  );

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

    setLoadingPlan(planType);
    setError(null);

    const ctx = await loadClientCompanyContext();
    if (!ctx?.companyId) {
      setError("No company context found. Complete signup first.");
      setLoadingPlan(null);
      return;
    }

    const response = await fetch("/api/payments/create-order", {
      method: "POST",
      headers: {
        ...buildClientScopeHeaders(ctx),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ planType }),
    });

    if (!response.ok) {
      const payload = (await response.json()) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
      setLoadingPlan(null);
      return;
    }

    router.push("/payment/succes");
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">BILLING</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Flexible plans for AI workforce scale</h1>
          <p className="mt-3 muted">7-day free trial, no card required. Activate billing when you are ready.</p>

          <div className="mt-5 inline-flex w-full rounded-xl border border-[#2f4672] bg-[#111f3c] p-1 sm:w-auto">
            <button
              onClick={() => setBillingMode("monthly")}
              className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold sm:flex-none ${billingMode === "monthly" ? "bg-blue-500/35 text-white" : "text-slate-300"}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingMode("yearly")}
              className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold sm:flex-none ${billingMode === "yearly" ? "bg-blue-500/35 text-white" : "text-slate-300"}`}
            >
              Yearly
            </button>
          </div>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          {mappedPlans.map((plan) => (
            <article key={plan.id} className="glass-card p-6">
              <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">{plan.label}</h2>
              <p className="mt-3 text-2xl font-bold sm:text-3xl">{plan.displayPrice}</p>
              <p className="muted">Auto USD shown outside India.</p>

              <ul className="mt-4 space-y-2 text-sm muted">
                <li>- 24/7 role-based AI employees</li>
                <li>- Structured training controls</li>
                <li>- Webchat + API-ready channels</li>
                <li>- Billing and referral dashboard</li>
              </ul>

              <button onClick={() => void startCheckout(plan.id)} disabled={loadingPlan === plan.id} className="btn-brand mt-6 w-full px-4 py-3">
                {loadingPlan === plan.id ? "Setting things up..." : "Activate AI Workforce"}
              </button>
            </article>
          ))}
        </section>

        {error ? <p className="mt-4 break-words rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}

        <section className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="glass-card p-5">
            <h3 className="font-semibold">Referral Commission</h3>
            <p className="mt-2 text-sm muted">Earn 10% per paid referral.</p>
          </article>
          <article className="glass-card p-5">
            <h3 className="font-semibold">Referral Discount</h3>
            <p className="mt-2 text-sm muted">New referred users can get up to 5% discount.</p>
          </article>
          <article className="glass-card p-5">
            <h3 className="font-semibold">Trial Access</h3>
            <p className="mt-2 text-sm muted">7 days free without payment method.</p>
          </article>
        </section>
      </main>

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
    </div>
  );
}
