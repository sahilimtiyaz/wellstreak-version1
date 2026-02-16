"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { PlanType } from "@/lib/types";

type SignupForm = {
  fullName: string;
  email: string;
  password: string;
  companyName: string;
  country: string;
  companySize: string;
  industry: string;
  businessGoals: string[];
  referralSource: string;
  planType: PlanType;
  acceptTerms: boolean;
};

const steps = [
  "Personal Info",
  "Company Info",
  "Company Size",
  "Industry",
  "AI Goals",
  "Referral",
  "Plan",
  "Terms",
];

const goals = [
  "Respond faster to inbound leads",
  "Run 24/7 customer support",
  "Automate HR screening",
  "Reduce staffing cost",
  "Unify communication channels",
];

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<SignupForm>({
    fullName: "",
    email: "",
    password: "",
    companyName: "",
    country: "IN",
    companySize: "1-10",
    industry: "Agencies",
    businessGoals: [],
    referralSource: "Google",
    planType: "single_monthly",
    acceptTerms: false,
  });

  const progress = useMemo(() => ((step + 1) / steps.length) * 100, [step]);

  const updateForm = <K extends keyof SignupForm>(key: K, value: SignupForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const nextStep = () => setStep((prev) => Math.min(prev + 1, steps.length - 1));
  const previousStep = () => setStep((prev) => Math.max(prev - 1, 0));

  const toggleGoal = (goal: string) => {
    setForm((prev) => {
      const exists = prev.businessGoals.includes(goal);
      return {
        ...prev,
        businessGoals: exists ? prev.businessGoals.filter((item) => item !== goal) : [...prev.businessGoals, goal],
      };
    });
  };

  const submit = async () => {
    setError(null);
    setLoading(true);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          full_name: form.fullName,
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    const userId = data.user?.id;
    if (!userId) {
      setError("Unable to complete signup. Please retry.");
      setLoading(false);
      return;
    }

    const createUserResult = await fetch("/api/users/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: userId,
        email: form.email,
        fullName: form.fullName,
        role: "owner",
      }),
    });

    if (!createUserResult.ok) {
      setError("Account created, but user profile bootstrap failed.");
      setLoading(false);
      return;
    }

    const companyResponse = await fetch("/api/company/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": userId,
      },
      body: JSON.stringify({
        companyName: form.companyName,
        industry: form.industry,
        size: form.companySize,
        country: form.country,
        businessGoals: form.businessGoals,
        referralSource: form.referralSource,
        selectedPlan: form.planType,
      }),
    });

    if (!companyResponse.ok) {
      const payload = (await companyResponse.json()) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Failed to create company profile.");
      setLoading(false);
      return;
    }

    router.push("/dashboard");
  };

  return (
    <div className="app-shell min-h-screen px-6 py-12">
      <div className="mx-auto w-full max-w-2xl card p-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand)]">Step-based onboarding</p>
        <h1 className="mt-2 text-3xl font-bold">Create your WellStreak-io workspace</h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)]">
          {steps[step]} ({step + 1}/{steps.length})
        </p>
        <div className="mt-4 h-2 rounded-full bg-[var(--surface-strong)]">
          <div className="h-2 rounded-full bg-[var(--brand)] transition-all" style={{ width: `${progress}%` }} />
        </div>

        <div className="mt-8 space-y-4">
          {step === 0 ? (
            <>
              <input
                placeholder="Full name"
                value={form.fullName}
                onChange={(event) => updateForm("fullName", event.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
              />
              <input
                placeholder="Work email"
                type="email"
                value={form.email}
                onChange={(event) => updateForm("email", event.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
              />
              <input
                placeholder="Password"
                type="password"
                value={form.password}
                onChange={(event) => updateForm("password", event.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
              />
            </>
          ) : null}

          {step === 1 ? (
            <>
              <input
                placeholder="Company name"
                value={form.companyName}
                onChange={(event) => updateForm("companyName", event.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
              />
              <select
                value={form.country}
                onChange={(event) => updateForm("country", event.target.value)}
                className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
              >
                <option value="IN">India</option>
                <option value="US">United States</option>
                <option value="AE">UAE</option>
                <option value="GB">United Kingdom</option>
              </select>
            </>
          ) : null}

          {step === 2 ? (
            <select
              value={form.companySize}
              onChange={(event) => updateForm("companySize", event.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
            >
              <option value="1-10">1-10 employees</option>
              <option value="11-50">11-50 employees</option>
              <option value="51-200">51-200 employees</option>
              <option value="200+">200+ employees</option>
            </select>
          ) : null}

          {step === 3 ? (
            <select
              value={form.industry}
              onChange={(event) => updateForm("industry", event.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
            >
              <option>Agencies</option>
              <option>E-commerce</option>
              <option>Coaching</option>
              <option>Service businesses</option>
              <option>Startups</option>
              <option>Healthcare / Wellness</option>
              <option>Education</option>
            </select>
          ) : null}

          {step === 4 ? (
            <div className="grid gap-2">
              {goals.map((goal) => (
                <button
                  key={goal}
                  onClick={() => toggleGoal(goal)}
                  className={`rounded-lg border px-3 py-2 text-left ${
                    form.businessGoals.includes(goal)
                      ? "border-[var(--brand)] bg-[var(--surface-strong)]"
                      : "border-[var(--border)] bg-white"
                  }`}
                  type="button"
                >
                  {goal}
                </button>
              ))}
            </div>
          ) : null}

          {step === 5 ? (
            <select
              value={form.referralSource}
              onChange={(event) => updateForm("referralSource", event.target.value)}
              className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
            >
              <option>Google</option>
              <option>Instagram</option>
              <option>LinkedIn</option>
              <option>YouTube</option>
              <option>Referral</option>
            </select>
          ) : null}

          {step === 6 ? (
            <div className="grid gap-3">
              <label className="card-soft flex cursor-pointer items-center gap-3 p-3">
                <input
                  checked={form.planType === "single_monthly"}
                  onChange={() => updateForm("planType", "single_monthly")}
                  type="radio"
                  name="plan"
                />
                <span>Single AI: INR 2,999/month</span>
              </label>
              <label className="card-soft flex cursor-pointer items-center gap-3 p-3">
                <input
                  checked={form.planType === "single_yearly"}
                  onChange={() => updateForm("planType", "single_yearly")}
                  type="radio"
                  name="plan"
                />
                <span>Single AI: INR 29,990/year</span>
              </label>
              <label className="card-soft flex cursor-pointer items-center gap-3 p-3">
                <input
                  checked={form.planType === "team_monthly"}
                  onChange={() => updateForm("planType", "team_monthly")}
                  type="radio"
                  name="plan"
                />
                <span>Full AI Team: INR 7,499/month</span>
              </label>
              <label className="card-soft flex cursor-pointer items-center gap-3 p-3">
                <input
                  checked={form.planType === "team_yearly"}
                  onChange={() => updateForm("planType", "team_yearly")}
                  type="radio"
                  name="plan"
                />
                <span>Full AI Team: INR 74,990/year</span>
              </label>
            </div>
          ) : null}

          {step === 7 ? (
            <label className="card-soft flex items-start gap-3 p-4">
              <input
                type="checkbox"
                checked={form.acceptTerms}
                onChange={(event) => updateForm("acceptTerms", event.target.checked)}
              />
              <span className="text-sm text-[var(--ink-muted)]">
                I accept the Terms and Privacy Policy, and I agree to data processing for AI response generation.
              </span>
            </label>
          ) : null}
        </div>

        {error ? <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}

        <div className="mt-8 flex items-center justify-between">
          <button
            type="button"
            onClick={previousStep}
            disabled={step === 0 || loading}
            className="rounded-lg border border-[var(--border)] px-4 py-2 disabled:opacity-50"
          >
            Back
          </button>
          {step < steps.length - 1 ? (
            <button type="button" onClick={nextStep} className="rounded-lg bg-[var(--brand)] px-4 py-2 text-white">
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={!form.acceptTerms || loading}
              className="rounded-lg bg-[var(--brand)] px-4 py-2 text-white disabled:opacity-50"
            >
              {loading ? "Creating account..." : "Create Workspace"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
