"use client";

import { useMemo, useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { PLAN_CONFIG } from "@/lib/constants";
import { formatPrice, inferCurrency } from "@/lib/currency";
import type { PlanType } from "@/lib/types";

const plans: PlanType[] = ["single_monthly", "single_yearly", "team_monthly", "team_yearly"];

export default function PricingPage() {
  const [loadingPlan, setLoadingPlan] = useState<PlanType | null>(null);

  // Replace with authenticated company id and country source in production.
  const companyId = "demo-company";
  const currency = inferCurrency("IN");

  const mappedPlans = useMemo(
    () =>
      plans.map((plan) => ({
        key: plan,
        label: PLAN_CONFIG[plan].label,
        cycle: PLAN_CONFIG[plan].cycle,
        displayPrice: formatPrice({ amountInInr: PLAN_CONFIG[plan].amountInInr, currency }),
      })),
    [currency],
  );

  const startCheckout = async (planType: PlanType) => {
    setLoadingPlan(planType);
    const response = await fetch("/api/payments/create-order", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-company-id": companyId,
      },
      body: JSON.stringify({ planType }),
    });

    if (!response.ok) {
      setLoadingPlan(null);
      return;
    }

    // At this point integrate Razorpay Checkout JS with returned order payload.
    window.location.href = "/payment/succes";
  };

  return (
    <div className="app-shell min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-6 pb-20 pt-10">
        <h1 className="text-4xl font-bold">Pricing and Billing</h1>
        <p className="mt-2 text-[var(--ink-muted)]">
          7-day free trial (no card), then structured plans for single AI or full AI workforce.
        </p>

        <section className="mt-8 grid gap-4 md:grid-cols-2">
          {mappedPlans.map((plan) => (
            <article key={plan.key} className="card p-6">
              <p className="text-sm font-semibold text-[var(--brand)]">{plan.cycle.toUpperCase()}</p>
              <h2 className="mt-1 text-2xl font-bold">{plan.label}</h2>
              <p className="mt-3 text-3xl font-bold">{plan.displayPrice}</p>
              <button
                onClick={() => void startCheckout(plan.key)}
                disabled={loadingPlan === plan.key}
                className="mt-6 rounded-lg bg-[var(--brand)] px-4 py-2 font-semibold text-white disabled:opacity-60"
              >
                {loadingPlan === plan.key ? "Creating order..." : "Choose Plan"}
              </button>
            </article>
          ))}
        </section>

        <section className="mt-8 card-soft p-6">
          <h3 className="text-xl font-bold">Referral and Trial Rules</h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--ink-muted)]">
            <li>Referral commission: 10% per paid referral.</li>
            <li>Referral discount for new users: up to 5%.</li>
            <li>Trial duration: 7 days, no card required.</li>
            <li>Auto-currency behavior: INR in India, USD outside India.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
