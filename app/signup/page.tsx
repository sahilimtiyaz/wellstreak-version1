"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/app/components/site-header";
import { getSupabaseClientConfigError, supabase } from "@/lib/supabase";
import type { PlanType } from "@/lib/types";

type SignupForm = {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  companyName: string;
  country: string;
  companySize: string;
  industry: string;
  businessGoals: string[];
  referralSource: string;
  planType: PlanType;
  acceptTerms: boolean;
};

const steps = ["Personal", "Company", "Size", "Industry", "Goals", "Referral", "Plan", "Terms"];

const goals = [
  "Respond to leads instantly",
  "Automate support operations",
  "Automate candidate screening",
  "Reduce repetitive workload",
  "Unify channel communication",
  "Improve conversion rate",
];

function fallbackName(email?: string | null) {
  if (!email) {
    return "Workspace Owner";
  }
  return email.split("@")[0];
}

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState<SignupForm>({
    fullName: "",
    email: "",
    password: "",
    phone: "",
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
  const configError = getSupabaseClientConfigError();
  const appUrl = typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_APP_URL || "";

  const updateForm = <K extends keyof SignupForm>(key: K, value: SignupForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleGoal = (goal: string) => {
    setForm((prev) => {
      const exists = prev.businessGoals.includes(goal);
      return {
        ...prev,
        businessGoals: exists ? prev.businessGoals.filter((item) => item !== goal) : [...prev.businessGoals, goal],
      };
    });
  };

  const ensureUserAndCompany = async (params: { userId: string; email: string; fullName: string }) => {
    const createUserResponse = await fetch("/api/users/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: params.userId,
        email: params.email,
        fullName: params.fullName,
        role: "owner",
      }),
    });

    if (!createUserResponse.ok) {
      const payload = (await createUserResponse.json()) as { error?: { message?: string } };
      throw new Error(payload.error?.message || "Unable to create user workspace profile.");
    }

    const companyResponse = await fetch("/api/company/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-id": params.userId,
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
      throw new Error(payload.error?.message || "Unable to create company profile.");
    }
  };

  const handleGoogleSignup = async () => {
    if (configError) {
      setError(configError);
      return;
    }

    setLoading(true);
    setError(null);

    const { error: googleError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${appUrl}/auth/callback?next=/signup`,
      },
    });

    if (googleError) {
      setError(googleError.message.includes("Unsupported provider")
        ? "Google signup is not enabled in the Supabase project currently configured in this app."
        : googleError.message);
      setLoading(false);
    }
  };

  const submit = async () => {
    if (configError) {
      setError(configError);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    if (!form.companyName || !form.industry || !form.companySize || !form.country) {
      setError("Please complete company details before creating workspace.");
      setLoading(false);
      return;
    }

    const { data: existingUserData } = await supabase.auth.getUser();
    const oauthUser = existingUserData.user;

    let userId: string | null = oauthUser?.id ?? null;
    let effectiveEmail = oauthUser?.email ?? form.email;
    let effectiveName = oauthUser
      ? (typeof oauthUser.user_metadata?.full_name === "string" ? oauthUser.user_metadata.full_name : fallbackName(oauthUser.email))
      : form.fullName;

    if (!oauthUser) {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          emailRedirectTo: `${appUrl}/auth/callback?next=/dashboard`,
          data: {
            full_name: form.fullName,
            phone: form.phone,
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      userId = data.user?.id ?? null;
      effectiveEmail = data.user?.email ?? form.email;
      effectiveName = form.fullName || fallbackName(effectiveEmail);

      if (!data.session) {
        setSuccess("Signup created. Verify your email from inbox/spam, then login to continue.");
      }
    }

    if (!userId || !effectiveEmail) {
      setError("Unable to determine account user information.");
      setLoading(false);
      return;
    }

    try {
      await ensureUserAndCompany({
        userId,
        email: effectiveEmail,
        fullName: effectiveName || fallbackName(effectiveEmail),
      });
    } catch (bootstrapError) {
      setError(String(bootstrapError));
      setLoading(false);
      return;
    }

    if (success) {
      setLoading(false);
      return;
    }

    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-6 py-12">
        <section className="glass-card p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">ONBOARDING</p>
              <h1 className="mt-2 font-[var(--font-space-grotesk)] text-4xl font-bold">Create your WellStreak AI workspace</h1>
            </div>
            <p className="text-sm muted">Step {step + 1} / {steps.length}</p>
          </div>

          <button type="button" onClick={handleGoogleSignup} className="btn-ghost mt-6 w-full px-4 py-3 font-semibold" disabled={loading}>
            Continue with Google
          </button>

          <div className="mt-6 h-2 rounded-full bg-[#152544]">
            <div className="h-2 rounded-full bg-gradient-to-r from-[#4f8cff] to-[#31d6c8] transition-all" style={{ width: `${progress}%` }} />
          </div>

          <div className="mt-7 space-y-4">
            {step === 0 ? (
              <>
                <input className="input" placeholder="Full Name" value={form.fullName} onChange={(e) => updateForm("fullName", e.target.value)} />
                <input className="input" type="email" placeholder="Work Email" value={form.email} onChange={(e) => updateForm("email", e.target.value)} />
                <input className="input" type="password" placeholder="Password" value={form.password} onChange={(e) => updateForm("password", e.target.value)} />
                <input className="input" placeholder="Phone (optional)" value={form.phone} onChange={(e) => updateForm("phone", e.target.value)} />
              </>
            ) : null}

            {step === 1 ? (
              <>
                <input className="input" placeholder="Company Name" value={form.companyName} onChange={(e) => updateForm("companyName", e.target.value)} />
                <select className="input" value={form.country} onChange={(e) => updateForm("country", e.target.value)}>
                  <option value="IN">India</option>
                  <option value="US">United States</option>
                  <option value="AE">UAE</option>
                  <option value="GB">United Kingdom</option>
                </select>
              </>
            ) : null}

            {step === 2 ? (
              <select className="input" value={form.companySize} onChange={(e) => updateForm("companySize", e.target.value)}>
                <option value="1-10">1-10 employees</option>
                <option value="11-50">11-50 employees</option>
                <option value="51-200">51-200 employees</option>
                <option value="200+">200+ employees</option>
              </select>
            ) : null}

            {step === 3 ? (
              <select className="input" value={form.industry} onChange={(e) => updateForm("industry", e.target.value)}>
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
              <div className="grid gap-2 sm:grid-cols-2">
                {goals.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => toggleGoal(goal)}
                    className={`rounded-xl border px-3 py-2 text-left text-sm ${
                      form.businessGoals.includes(goal)
                        ? "border-blue-300/60 bg-blue-500/20 text-white"
                        : "border-[#2c3d66] bg-[#101b33] text-slate-300"
                    }`}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            ) : null}

            {step === 5 ? (
              <select className="input" value={form.referralSource} onChange={(e) => updateForm("referralSource", e.target.value)}>
                <option>Google</option>
                <option>Instagram</option>
                <option>YouTube</option>
                <option>Referral</option>
                <option>LinkedIn</option>
              </select>
            ) : null}

            {step === 6 ? (
              <div className="space-y-2">
                <label className="glass-card-soft flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2">
                  <input type="radio" name="plan" checked={form.planType === "single_monthly"} onChange={() => updateForm("planType", "single_monthly")} />
                  <span>Single AI - INR 2,999 / month</span>
                </label>
                <label className="glass-card-soft flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2">
                  <input type="radio" name="plan" checked={form.planType === "single_yearly"} onChange={() => updateForm("planType", "single_yearly")} />
                  <span>Single AI - INR 29,990 / year</span>
                </label>
                <label className="glass-card-soft flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2">
                  <input type="radio" name="plan" checked={form.planType === "team_monthly"} onChange={() => updateForm("planType", "team_monthly")} />
                  <span>Full AI Team - INR 7,499 / month</span>
                </label>
                <label className="glass-card-soft flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2">
                  <input type="radio" name="plan" checked={form.planType === "team_yearly"} onChange={() => updateForm("planType", "team_yearly")} />
                  <span>Full AI Team - INR 74,990 / year</span>
                </label>
              </div>
            ) : null}

            {step === 7 ? (
              <label className="glass-card-soft flex items-start gap-3 rounded-xl px-3 py-3 text-sm muted">
                <input type="checkbox" checked={form.acceptTerms} onChange={(e) => updateForm("acceptTerms", e.target.checked)} />
                <span>I accept Terms and Privacy Policy and agree to secure data usage for structured AI responses.</span>
              </label>
            ) : null}
          </div>

          {error ? <p className="mt-4 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
          {success ? <p className="mt-4 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{success}</p> : null}

          <div className="mt-8 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep((prev) => Math.max(prev - 1, 0))}
              disabled={step === 0 || loading}
              className="btn-ghost px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              Back
            </button>
            {step < steps.length - 1 ? (
              <button type="button" onClick={() => setStep((prev) => Math.min(prev + 1, steps.length - 1))} className="btn-brand px-4 py-2 text-sm">
                Continue
              </button>
            ) : (
              <button type="button" onClick={submit} disabled={loading || !form.acceptTerms} className="btn-brand px-4 py-2 text-sm disabled:opacity-50">
                {loading ? "Creating..." : "Create Workspace"}
              </button>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
