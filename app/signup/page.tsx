"use client";

export const dynamic = "force-dynamic";

import { useMemo, useState } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { FacebookIcon, GithubIcon, GoogleIcon } from "@/app/components/brand-icons";
import { BrandLoader } from "@/app/components/brand-loader";
import { SiteHeader } from "@/app/components/site-header";
import {
  buildCompanyCreatePayloadVariants,
  buildCompanyUpdatePayloadVariants,
  isCompaniesCompatibilityRetryError,
} from "@/lib/company-profile";
import { isOnboardingProfilesMissing } from "@/lib/onboarding-profile";
import { getSupabaseClientConfigError, supabase } from "@/lib/supabase";
import type { PlanType } from "@/lib/types";
import { buildUserProfilePayload, isUsersEmailColumnMissing } from "@/lib/user-profile";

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
  referralCode: string;
  couponCode: string;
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

type OAuthProvider = "google" | "github" | "facebook";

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
    referralCode: "",
    couponCode: "",
    planType: "single_monthly",
    acceptTerms: false,
  });

  const progress = useMemo(() => ((step + 1) / steps.length) * 100, [step]);
  const configError = getSupabaseClientConfigError();
  const appUrl = typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_APP_URL || "";

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref")?.trim().toUpperCase() ?? "";
    const coupon = params.get("coupon")?.trim().toUpperCase() ?? "";

    if (!ref && !coupon) {
      return;
    }

    setForm((prev) => ({
      ...prev,
      referralCode: ref || prev.referralCode,
      couponCode: coupon || prev.couponCode,
      referralSource: ref || coupon ? "Referral" : prev.referralSource,
    }));
  }, []);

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

  const ensureUserProfile = async (params: { userId: string; email: string; fullName: string }) => {
    const createUserResponse = await fetch("/api/users/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-id": params.userId },
      body: JSON.stringify({
        id: params.userId,
        email: params.email,
        fullName: params.fullName,
        role: "owner",
      }),
    });

    if (createUserResponse.ok) {
      return { ok: true as const };
    }

    const apiPayload = (await createUserResponse.json().catch(() => ({}))) as {
      error?: { message?: string; details?: string };
    };

    const withEmail = await supabase.from("users").upsert(
      buildUserProfilePayload({
        id: params.userId,
        email: params.email,
        fullName: params.fullName,
        role: "owner",
        includeEmail: true,
      }),
      { onConflict: "id" },
    );

    if (withEmail.error && isUsersEmailColumnMissing(withEmail.error)) {
      const withoutEmail = await supabase.from("users").upsert(
        buildUserProfilePayload({
          id: params.userId,
          fullName: params.fullName,
          role: "owner",
          includeEmail: false,
        }),
        { onConflict: "id" },
      );

      if (withoutEmail.error) {
        return {
          ok: false as const,
          error:
            apiPayload.error?.details ||
            withoutEmail.error.message ||
            apiPayload.error?.message ||
            "Unable to create user profile.",
        };
      }

      return { ok: true as const };
    }

    if (withEmail.error) {
      return {
        ok: false as const,
        error:
          apiPayload.error?.details ||
          withEmail.error.message ||
          apiPayload.error?.message ||
          "Unable to create user profile.",
      };
    }

    return { ok: true as const };
  };

  const ensureCompany = async (params: { userId: string }) => {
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
        referralCode: form.referralCode || form.couponCode || undefined,
        couponCode: form.couponCode || undefined,
        selectedPlan: form.planType,
      }),
    });

    if (companyResponse.ok) {
      return;
    }

    const responsePayload = (await companyResponse.json().catch(() => ({}))) as {
      error?: { message?: string; details?: string };
    };

    const existingUser = await supabase.from("users").select("company_id").eq("id", params.userId).maybeSingle();

    if (existingUser.data?.company_id) {
      const updateVariants = buildCompanyUpdatePayloadVariants({
        companyName: form.companyName,
        industry: form.industry,
        size: form.companySize,
        country: form.country,
        selectedPlan: form.planType,
      });

      let updated = false;
      let companyUpdateErrorMessage: string | undefined;

      for (const payload of updateVariants) {
        const updateAttempt = await supabase
          .from("companies")
          .update(payload)
          .eq("id", existingUser.data.company_id)
          .select("id")
          .single();

        if (!updateAttempt.error && updateAttempt.data) {
          updated = true;
          break;
        }

        companyUpdateErrorMessage = updateAttempt.error?.message ?? companyUpdateErrorMessage;
        if (!isCompaniesCompatibilityRetryError(updateAttempt.error)) {
          break;
        }
      }

      if (!updated) {
        throw new Error(
          responsePayload.error?.details ||
            companyUpdateErrorMessage ||
            responsePayload.error?.message ||
            "Unable to update company profile.",
        );
      }

      const onboardingUpdate = await supabase.from("onboarding_profiles").upsert({
        user_id: params.userId,
        company_id: existingUser.data.company_id,
        goals: form.businessGoals,
        referral_source: form.referralSource,
        referral_code: form.referralCode || null,
        coupon_code: form.couponCode || null,
        completed_at: new Date().toISOString(),
      });
      if (onboardingUpdate.error && !isOnboardingProfilesMissing(onboardingUpdate.error)) {
        throw new Error(onboardingUpdate.error.message || "Failed to save onboarding profile.");
      }

      return;
    }

    const trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const variants = buildCompanyCreatePayloadVariants({
      companyName: form.companyName,
      industry: form.industry,
      size: form.companySize,
      country: form.country,
      selectedPlan: form.planType,
      trialEndsAt,
    });

    let companyInsertData: { id: string } | null = null;
    let companyInsertErrorMessage: string | undefined;

    for (const payload of variants) {
      const attempt = await supabase.from("companies").insert(payload).select("id").single();

      if (!attempt.error && attempt.data) {
        companyInsertData = attempt.data as { id: string };
        break;
      }

      companyInsertErrorMessage = attempt.error?.message ?? companyInsertErrorMessage;
      if (!isCompaniesCompatibilityRetryError(attempt.error)) {
        break;
      }
    }

    if (!companyInsertData) {
      throw new Error(
        responsePayload.error?.details ||
          companyInsertErrorMessage ||
          responsePayload.error?.message ||
          "Unable to create company profile.",
      );
    }

    const userUpdate = await supabase.from("users").update({ company_id: companyInsertData.id }).eq("id", params.userId);
    if (userUpdate.error) {
      throw new Error(userUpdate.error.message || "Failed to link user with company.");
    }

    const onboardingUpsert = await supabase.from("onboarding_profiles").upsert({
      user_id: params.userId,
      company_id: companyInsertData.id,
      goals: form.businessGoals,
      referral_source: form.referralSource,
      referral_code: form.referralCode || null,
      coupon_code: form.couponCode || null,
      completed_at: new Date().toISOString(),
    });
    if (onboardingUpsert.error && !isOnboardingProfilesMissing(onboardingUpsert.error)) {
      throw new Error(onboardingUpsert.error.message || "Failed to save onboarding profile.");
    }
  };

  const handleOAuthSignup = async (provider: OAuthProvider) => {
    if (configError) {
      setError(configError);
      return;
    }

    setLoading(true);
    setError(null);

    const { error: providerError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${appUrl}/auth/callback?next=/signup`,
      },
    });

    if (providerError) {
      setError(
        providerError.message.includes("Unsupported provider")
          ? `${provider} signup is not enabled in the Supabase project currently configured in this app.`
          : providerError.message,
      );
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
    let alreadyBootstrapped = false;

    let userId: string | null = oauthUser?.id ?? null;
    let effectiveEmail = oauthUser?.email ?? form.email;
    let effectiveName = oauthUser
      ? (typeof oauthUser.user_metadata?.full_name === "string" ? oauthUser.user_metadata.full_name : fallbackName(oauthUser.email))
      : form.fullName;

    if (!oauthUser) {
      if (!form.email || !form.password || !form.fullName) {
        setError("Full name, email, and password are required.");
        setLoading(false);
        return;
      }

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

      const needsEmailVerification = !data.session;
      if (!data.session) {
        setSuccess("Signup created. Verify your email from inbox/spam, then login to continue.");
      }

      if (!userId || !effectiveEmail) {
        setError("Unable to determine account user information.");
        setLoading(false);
        return;
      }

      try {
        const profileResult = await ensureUserProfile({
          userId,
          email: effectiveEmail,
          fullName: effectiveName || fallbackName(effectiveEmail),
        });
        await ensureCompany({ userId });
        if (!profileResult.ok) {
          setSuccess(
            "Workspace created. Profile sync had a warning but onboarding completed successfully.",
          );
        }
        alreadyBootstrapped = true;
      } catch (bootstrapError) {
        setError(
          bootstrapError instanceof Error ? bootstrapError.message : "Failed to initialize workspace profile.",
        );
        setLoading(false);
        return;
      }

      if (needsEmailVerification) {
        setLoading(false);
        return;
      }
    }

    if (!userId || !effectiveEmail) {
      setError("Unable to determine account user information.");
      setLoading(false);
      return;
    }

    if (!alreadyBootstrapped) {
      try {
        const profileResult = await ensureUserProfile({
          userId,
          email: effectiveEmail,
          fullName: effectiveName || fallbackName(effectiveEmail),
        });
        await ensureCompany({ userId });
        if (!profileResult.ok) {
          setSuccess(
            "Workspace created. Profile sync had a warning but onboarding completed successfully.",
          );
        }
      } catch (bootstrapError) {
        setError(
          bootstrapError instanceof Error ? bootstrapError.message : "Failed to initialize workspace profile.",
        );
        setLoading(false);
        return;
      }
    }

    router.push("/dashboard");
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="glass-card p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">ONBOARDING</p>
              <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">Create your WellStreak AI workspace</h1>
            </div>
            <p className="text-xs muted sm:text-sm">Step {step + 1} / {steps.length}</p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
            <button type="button" onClick={() => void handleOAuthSignup("google")} className="btn-ghost inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold" disabled={loading}>
              <GoogleIcon className="h-4 w-4" />
              Google
            </button>
            <button type="button" onClick={() => void handleOAuthSignup("github")} className="btn-ghost inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold" disabled={loading}>
              <GithubIcon className="h-4 w-4" />
              GitHub
            </button>
            <button type="button" onClick={() => void handleOAuthSignup("facebook")} className="btn-ghost inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold" disabled={loading}>
              <FacebookIcon className="h-4 w-4" />
              Facebook
            </button>
          </div>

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
              <div className="space-y-3">
                <select className="input" value={form.referralSource} onChange={(e) => updateForm("referralSource", e.target.value)}>
                  <option>Google</option>
                  <option>Instagram</option>
                  <option>YouTube</option>
                  <option>Referral</option>
                  <option>LinkedIn</option>
                </select>
                <input
                  className="input"
                  value={form.referralCode}
                  onChange={(e) => updateForm("referralCode", e.target.value.toUpperCase())}
                  placeholder="Referral Code (optional)"
                />
                <input
                  className="input"
                  value={form.couponCode}
                  onChange={(e) => updateForm("couponCode", e.target.value.toUpperCase())}
                  placeholder="Coupon Code (optional)"
                />
                <p className="text-xs muted">
                  Use a valid referral code to unlock referral discount on first paid billing cycle.
                </p>
              </div>
            ) : null}

            {step === 6 ? (
              <div className="space-y-2">
                <label className="glass-card-soft flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2">
                  <input className="mt-0.5 shrink-0" type="radio" name="plan" checked={form.planType === "single_monthly"} onChange={() => updateForm("planType", "single_monthly")} />
                  <span className="text-sm sm:text-base">Single AI - INR 2,999 / month</span>
                </label>
                <label className="glass-card-soft flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2">
                  <input className="mt-0.5 shrink-0" type="radio" name="plan" checked={form.planType === "single_yearly"} onChange={() => updateForm("planType", "single_yearly")} />
                  <span className="text-sm sm:text-base">Single AI - INR 29,990 / year</span>
                </label>
                <label className="glass-card-soft flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2">
                  <input className="mt-0.5 shrink-0" type="radio" name="plan" checked={form.planType === "team_monthly"} onChange={() => updateForm("planType", "team_monthly")} />
                  <span className="text-sm sm:text-base">Full AI Team - INR 7,499 / month</span>
                </label>
                <label className="glass-card-soft flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2">
                  <input className="mt-0.5 shrink-0" type="radio" name="plan" checked={form.planType === "team_yearly"} onChange={() => updateForm("planType", "team_yearly")} />
                  <span className="text-sm sm:text-base">Full AI Team - INR 74,990 / year</span>
                </label>
              </div>
            ) : null}

            {step === 7 ? (
              <label className="glass-card-soft flex items-start gap-3 rounded-xl px-3 py-3 text-sm muted">
                <input className="mt-0.5 shrink-0" type="checkbox" checked={form.acceptTerms} onChange={(e) => updateForm("acceptTerms", e.target.checked)} />
                <span>
                  I accept Terms and Privacy Policy, and agree to referral terms if a referral/coupon code is used.
                  Referral terms: one code per new workspace, no self-referrals, and rewards apply only after successful paid conversion.
                </span>
              </label>
            ) : null}
          </div>

          {error ? <p className="mt-4 break-words rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
          {success ? <p className="mt-4 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{success}</p> : null}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => setStep((prev) => Math.max(prev - 1, 0))}
              disabled={step === 0 || loading}
              className="btn-ghost w-full px-4 py-2 text-sm font-semibold disabled:opacity-50 sm:w-auto"
            >
              Back
            </button>
            {step < steps.length - 1 ? (
              <button type="button" onClick={() => setStep((prev) => Math.min(prev + 1, steps.length - 1))} className="btn-brand w-full px-4 py-2 text-sm sm:w-auto">
                Continue
              </button>
            ) : (
              <button type="button" onClick={submit} disabled={loading || !form.acceptTerms} className="btn-brand w-full px-4 py-2 text-sm disabled:opacity-50 sm:w-auto">
                {loading ? "Creating..." : "Create Workspace"}
              </button>
            )}
          </div>
        </section>
      </main>
      {loading ? (
        <div className="fixed inset-0 z-[80] bg-[#060b18]/82 px-4 py-6 backdrop-blur-sm">
          <BrandLoader title="Completing Signup" subtitle="Provisioning workspace, profile, and onboarding context." centered compact />
        </div>
      ) : null}
    </div>
  );
}


