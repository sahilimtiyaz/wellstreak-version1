"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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

type OAuthProvider = "google" | "github" | "facebook";

type AuthContextState = {
  userId: string;
  email: string;
  needsEmailVerification: boolean;
};

const detailSteps = ["Personal", "Company", "Size", "Industry", "Goals", "Referral", "Plan", "Terms"];
const totalSteps = detailSteps.length + 1;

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
  const [authCompleted, setAuthCompleted] = useState(false);
  const [authContext, setAuthContext] = useState<AuthContextState | null>(null);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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

  const progress = useMemo(() => {
    const completedStepCount = authCompleted ? step + 2 : 1;
    return (completedStepCount / totalSteps) * 100;
  }, [authCompleted, step]);

  const configError = getSupabaseClientConfigError();
  const appUrl = typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_APP_URL || "";

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref")?.trim().toUpperCase() ?? "";
    const coupon = params.get("coupon")?.trim().toUpperCase() ?? "";

    if (ref || coupon) {
      setForm((prev) => ({
        ...prev,
        referralCode: ref || prev.referralCode,
        couponCode: coupon || prev.couponCode,
        referralSource: ref || coupon ? "Referral" : prev.referralSource,
      }));
    }
  }, []);

  useEffect(() => {
    let active = true;

    const hydrateAuthFromSession = async () => {
      const { data, error: userError } = await supabase.auth.getUser();
      if (!active || userError || !data.user) {
        return;
      }

      const profileLookup = await supabase
        .from("users")
        .select("company_id")
        .eq("id", data.user.id)
        .maybeSingle();

      if (profileLookup.data?.company_id) {
        router.replace("/dashboard");
        return;
      }

      setAuthCompleted(true);
      setAuthContext({
        userId: data.user.id,
        email: data.user.email ?? "",
        needsEmailVerification: false,
      });

      setForm((prev) => ({
        ...prev,
        email: prev.email || data.user.email || "",
        fullName:
          prev.fullName ||
          (typeof data.user.user_metadata?.full_name === "string"
            ? data.user.user_metadata.full_name
            : fallbackName(data.user.email)),
      }));
    };

    void hydrateAuthFromSession();
    return () => {
      active = false;
    };
  }, [router]);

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

  const validateDetailStep = (stepIndex: number) => {
    if (stepIndex === 0 && !form.fullName.trim()) {
      return "Please enter your full name to continue.";
    }
    if (stepIndex === 1) {
      if (!form.companyName.trim()) {
        return "Please enter your company name.";
      }
      if (!form.country.trim()) {
        return "Please select your country.";
      }
    }
    if (stepIndex === 2 && !form.companySize.trim()) {
      return "Please select your company size.";
    }
    if (stepIndex === 3 && !form.industry.trim()) {
      return "Please select your industry.";
    }
    if (stepIndex === 4 && form.businessGoals.length === 0) {
      return "Please select at least one business goal.";
    }
    if (stepIndex === 7 && !form.acceptTerms) {
      return "Please accept Terms and Privacy Policy to continue.";
    }
    return null;
  };

  const validateAuthStep = () => {
    if (!form.fullName.trim()) {
      return "Please enter your full name.";
    }
    if (!form.email.trim()) {
      return "Please enter your work email.";
    }
    if (!form.password) {
      return "Please enter a password.";
    }
    if (form.password.length < 8) {
      return "Password must be at least 8 characters.";
    }
    if (!confirmPassword) {
      return "Please confirm your password.";
    }
    if (form.password !== confirmPassword) {
      return "Password and confirm password do not match.";
    }
    return null;
  };

  const handleOAuthSignup = async (provider: OAuthProvider) => {
    if (configError) {
      setError(configError);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    const redirectNext = encodeURIComponent("/signup?auth=1");
    const { error: providerError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${appUrl}/auth/callback?next=${redirectNext}`,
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

  const handleAuthContinue = async () => {
    if (configError) {
      setError(configError);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    const { data: existingUserData } = await supabase.auth.getUser();
    const existingUser = existingUserData.user;

    if (existingUser) {
      setAuthCompleted(true);
      setAuthContext({
        userId: existingUser.id,
        email: existingUser.email ?? form.email,
        needsEmailVerification: false,
      });
      setForm((prev) => ({
        ...prev,
        email: prev.email || existingUser.email || "",
        fullName:
          prev.fullName ||
          (typeof existingUser.user_metadata?.full_name === "string"
            ? existingUser.user_metadata.full_name
            : fallbackName(existingUser.email)),
      }));
      setLoading(false);
      return;
    }

    const authValidationError = validateAuthStep();
    if (authValidationError) {
      setError(authValidationError);
      setLoading(false);
      return;
    }

    const redirectNext = encodeURIComponent("/signup?auth=1");
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        emailRedirectTo: `${appUrl}/auth/callback?next=${redirectNext}`,
        data: {
          full_name: form.fullName.trim(),
          phone: form.phone.trim() || null,
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    const userId = data.user?.id ?? null;
    const effectiveEmail = data.user?.email ?? form.email.trim();
    const effectiveName = form.fullName.trim() || fallbackName(effectiveEmail);

    if (!userId || !effectiveEmail) {
      setError("Unable to determine account user information.");
      setLoading(false);
      return;
    }

    const profileResult = await ensureUserProfile({
      userId,
      email: effectiveEmail,
      fullName: effectiveName,
    });

    if (!profileResult.ok) {
      setError(profileResult.error ?? "Failed to create user profile.");
      setLoading(false);
      return;
    }

    setAuthContext({
      userId,
      email: effectiveEmail,
      needsEmailVerification: !data.session,
    });
    setAuthCompleted(true);
    setStep(0);
    if (!data.session) {
      setSuccess(
        "Account created. Verify your email from inbox/spam to activate dashboard login. You can continue onboarding now.",
      );
    } else {
      setSuccess("Authentication complete. Continue with company setup.");
    }
    setLoading(false);
  };

  const handleDetailNext = () => {
    const validationError = validateDetailStep(step);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError(null);
    setStep((prev) => Math.min(prev + 1, detailSteps.length - 1));
  };

  const submit = async () => {
    if (configError) {
      setError(configError);
      return;
    }

    const validationError = validateDetailStep(step);
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    let userId = authContext?.userId ?? null;
    let effectiveEmail = authContext?.email ?? form.email.trim();
    let effectiveName = form.fullName.trim() || fallbackName(effectiveEmail);
    let needsEmailVerification = authContext?.needsEmailVerification ?? false;

    if (!userId) {
      const { data: existingUserData } = await supabase.auth.getUser();
      const currentUser = existingUserData.user;
      if (currentUser) {
        userId = currentUser.id;
        effectiveEmail = currentUser.email ?? effectiveEmail;
        effectiveName =
          form.fullName.trim() ||
          (typeof currentUser.user_metadata?.full_name === "string"
            ? currentUser.user_metadata.full_name
            : fallbackName(currentUser.email));
        needsEmailVerification = false;
      }
    }

    if (!userId || !effectiveEmail) {
      setError("Authentication context is missing. Complete account authentication first.");
      setLoading(false);
      return;
    }

    try {
      const profileResult = await ensureUserProfile({
        userId,
        email: effectiveEmail,
        fullName: effectiveName,
      });

      if (!profileResult.ok) {
        throw new Error(profileResult.error || "Failed to create user profile.");
      }

      await ensureCompany({ userId });

      if (needsEmailVerification) {
        setSuccess("Workspace created. Verify your email before logging in to the dashboard.");
        router.push("/login");
        return;
      }

      router.push("/dashboard");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Failed to complete workspace setup.");
    } finally {
      setLoading(false);
    }
  };

  const currentStepLabel = authCompleted ? detailSteps[step] : "Auth";
  const currentStepCount = authCompleted ? step + 2 : 1;

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="glass-card p-5 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">ONBOARDING</p>
              <h1 className="mt-2 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">
                Create your WellStreak AI workspace
              </h1>
              <p className="mt-2 text-sm muted">Step {currentStepLabel}</p>
            </div>
            <p className="text-xs muted sm:text-sm">
              Step {currentStepCount} / {totalSteps}
            </p>
          </div>

          <div className="mt-6 h-2 rounded-full bg-[#152544]">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-[#4f8cff] to-[#31d6c8] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>

          {!authCompleted ? (
            <div className="mt-7 space-y-5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => void handleOAuthSignup("google")}
                  className="btn-ghost inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold"
                  disabled={loading}
                >
                  <GoogleIcon className="h-4 w-4" />
                  Google
                </button>
                <button
                  type="button"
                  onClick={() => void handleOAuthSignup("github")}
                  className="btn-ghost inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold"
                  disabled={loading}
                >
                  <GithubIcon className="h-4 w-4" />
                  GitHub
                </button>
                <button
                  type="button"
                  onClick={() => void handleOAuthSignup("facebook")}
                  className="btn-ghost inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold"
                  disabled={loading}
                >
                  <FacebookIcon className="h-4 w-4" />
                  Facebook
                </button>
              </div>

              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-white/15" />
                <span className="text-xs uppercase tracking-[0.18em] text-white/55">or</span>
                <span className="h-px flex-1 bg-white/15" />
              </div>

              <div className="space-y-4">
                <input
                  className="input"
                  placeholder="Full Name"
                  value={form.fullName}
                  onChange={(event) => updateForm("fullName", event.target.value)}
                />
                <input
                  className="input"
                  type="email"
                  placeholder="Work Email"
                  value={form.email}
                  onChange={(event) => updateForm("email", event.target.value)}
                />
                <div className="relative">
                  <input
                    className="input pr-20"
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={form.password}
                    onChange={(event) => updateForm("password", event.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md border border-white/20 px-2 py-1 text-xs font-semibold text-white/80"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <div className="relative">
                  <input
                    className="input pr-20"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md border border-white/20 px-2 py-1 text-xs font-semibold text-white/80"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <input
                  className="input"
                  placeholder="Phone (optional)"
                  value={form.phone}
                  onChange={(event) => updateForm("phone", event.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="mt-7 space-y-4">
              {step === 0 ? (
                <>
                  <input
                    className="input"
                    placeholder="Full Name"
                    value={form.fullName}
                    onChange={(event) => updateForm("fullName", event.target.value)}
                  />
                  <input className="input opacity-80" type="email" value={form.email} readOnly />
                  <input
                    className="input"
                    placeholder="Phone (optional)"
                    value={form.phone}
                    onChange={(event) => updateForm("phone", event.target.value)}
                  />
                </>
              ) : null}

              {step === 1 ? (
                <>
                  <input
                    className="input"
                    placeholder="Company Name"
                    value={form.companyName}
                    onChange={(event) => updateForm("companyName", event.target.value)}
                  />
                  <select className="input" value={form.country} onChange={(event) => updateForm("country", event.target.value)}>
                    <option value="IN">India</option>
                    <option value="US">United States</option>
                    <option value="AE">UAE</option>
                    <option value="GB">United Kingdom</option>
                  </select>
                </>
              ) : null}

              {step === 2 ? (
                <select className="input" value={form.companySize} onChange={(event) => updateForm("companySize", event.target.value)}>
                  <option value="1-10">1-10 employees</option>
                  <option value="11-50">11-50 employees</option>
                  <option value="51-200">51-200 employees</option>
                  <option value="200+">200+ employees</option>
                </select>
              ) : null}

              {step === 3 ? (
                <select className="input" value={form.industry} onChange={(event) => updateForm("industry", event.target.value)}>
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
                  <select className="input" value={form.referralSource} onChange={(event) => updateForm("referralSource", event.target.value)}>
                    <option>Google</option>
                    <option>Instagram</option>
                    <option>YouTube</option>
                    <option>Referral</option>
                    <option>LinkedIn</option>
                  </select>
                  <input
                    className="input"
                    value={form.referralCode}
                    onChange={(event) => updateForm("referralCode", event.target.value.toUpperCase())}
                    placeholder="Referral Code (optional)"
                  />
                  <input
                    className="input"
                    value={form.couponCode}
                    onChange={(event) => updateForm("couponCode", event.target.value.toUpperCase())}
                    placeholder="Coupon Code (optional)"
                  />
                  <p className="text-xs muted">
                    Use a valid referral code to unlock referral discount on the first paid billing cycle.
                  </p>
                </div>
              ) : null}

              {step === 6 ? (
                <div className="space-y-2">
                  <label className="glass-card-soft flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2">
                    <input
                      className="mt-0.5 shrink-0"
                      type="radio"
                      name="plan"
                      checked={form.planType === "single_monthly"}
                      onChange={() => updateForm("planType", "single_monthly")}
                    />
                    <span className="text-sm sm:text-base">Single AI - INR 2,999 / month</span>
                  </label>
                  <label className="glass-card-soft flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2">
                    <input
                      className="mt-0.5 shrink-0"
                      type="radio"
                      name="plan"
                      checked={form.planType === "single_yearly"}
                      onChange={() => updateForm("planType", "single_yearly")}
                    />
                    <span className="text-sm sm:text-base">Single AI - INR 29,990 / year</span>
                  </label>
                  <label className="glass-card-soft flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2">
                    <input
                      className="mt-0.5 shrink-0"
                      type="radio"
                      name="plan"
                      checked={form.planType === "team_monthly"}
                      onChange={() => updateForm("planType", "team_monthly")}
                    />
                    <span className="text-sm sm:text-base">Full AI Team - INR 7,499 / month</span>
                  </label>
                  <label className="glass-card-soft flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2">
                    <input
                      className="mt-0.5 shrink-0"
                      type="radio"
                      name="plan"
                      checked={form.planType === "team_yearly"}
                      onChange={() => updateForm("planType", "team_yearly")}
                    />
                    <span className="text-sm sm:text-base">Full AI Team - INR 74,990 / year</span>
                  </label>
                </div>
              ) : null}

              {step === 7 ? (
                <label className="glass-card-soft flex items-start gap-3 rounded-xl px-3 py-3 text-sm muted">
                  <input
                    className="mt-0.5 shrink-0"
                    type="checkbox"
                    checked={form.acceptTerms}
                    onChange={(event) => updateForm("acceptTerms", event.target.checked)}
                  />
                  <span>
                    I accept Terms and Privacy Policy, and agree to referral terms if a referral/coupon code is used.
                    Referral terms: one code per new workspace, no self-referrals, and rewards apply only after
                    successful paid conversion.
                  </span>
                </label>
              ) : null}
            </div>
          )}

          {error ? (
            <p className="mt-4 break-words rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </p>
          ) : null}
          {success ? (
            <p className="mt-4 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
              {success}
            </p>
          ) : null}

          {!authCompleted ? (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm muted">
                Already have an account?{" "}
                <Link href="/login" className="font-semibold text-white">
                  Login
                </Link>
              </p>
              <button
                type="button"
                onClick={() => void handleAuthContinue()}
                className="btn-brand w-full px-4 py-2 text-sm sm:w-auto"
                disabled={loading}
              >
                {loading ? "Authenticating..." : "Continue to Company Details"}
              </button>
            </div>
          ) : (
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={() => setStep((prev) => Math.max(prev - 1, 0))}
                disabled={step === 0 || loading}
                className="btn-ghost w-full px-4 py-2 text-sm font-semibold disabled:opacity-50 sm:w-auto"
              >
                Back
              </button>
              {step < detailSteps.length - 1 ? (
                <button type="button" onClick={() => handleDetailNext()} className="btn-brand w-full px-4 py-2 text-sm sm:w-auto">
                  Continue
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void submit()}
                  disabled={loading || !form.acceptTerms}
                  className="btn-brand w-full px-4 py-2 text-sm disabled:opacity-50 sm:w-auto"
                >
                  {loading ? "Creating..." : "Create Workspace"}
                </button>
              )}
            </div>
          )}
        </section>
      </main>

      {loading ? (
        <div className="fixed inset-0 z-[80] bg-[#060b18]/82 px-4 py-6 backdrop-blur-sm">
          <BrandLoader
            title={authCompleted ? "Completing Signup" : "Authenticating Account"}
            subtitle={
              authCompleted
                ? "Provisioning workspace, profile, and onboarding context."
                : "Creating secure account and preparing onboarding."
            }
            centered
            compact
          />
        </div>
      ) : null}
    </div>
  );
}
