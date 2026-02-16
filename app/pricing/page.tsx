"use client";

import { useMemo, useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { PLAN_CONFIG } from "@/lib/constants";
import { formatPrice, inferCurrency } from "@/lib/currency";
import { loadClientCompanyContext } from "@/lib/client-context";
import type { PlanType } from "@/lib/types";

const monthlyPlans: PlanType[] = ["single_monthly", "team_monthly"];
const yearlyPlans: PlanType[] = ["single_yearly", "team_yearly"];

export default function PricingPage() {
  const [billingMode, setBillingMode] = useState<"monthly" | "yearly">("monthly");
  const [loadingPlan, setLoadingPlan] = useState<PlanType | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const startCheckout = async (planType: PlanType) => {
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
        "Content-Type": "application/json",
        "x-company-id": ctx.companyId,
        "x-user-id": ctx.userId,
      },
      body: JSON.stringify({ planType }),
    });

    if (!response.ok) {
      const payload = (await response.json()) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Unable to create payment order.");
      setLoadingPlan(null);
      return;
    }

    window.location.href = "/payment/succes";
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
                {loadingPlan === plan.id ? "Creating order..." : "Select Plan"}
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
    </div>
  );
}
