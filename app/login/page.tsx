"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { FacebookIcon, GithubIcon, GoogleIcon } from "@/app/components/brand-icons";
import { BrandLoader } from "@/app/components/brand-loader";
import { SiteHeader } from "@/app/components/site-header";
import { loadClientCompanyContext } from "@/lib/client-context";
import { getSupabaseClientConfigError, supabase } from "@/lib/supabase";
import { buildUserProfilePayload, isUsersEmailColumnMissing } from "@/lib/user-profile";

type OAuthProvider = "google" | "github" | "facebook";

function getAuthMessage(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("email not confirmed")) {
    return "Email is not verified. Check your inbox/spam and click the verification link, then login.";
  }

  if (normalized.includes("invalid login credentials")) {
    return "Invalid email or password.";
  }

  return message;
}

function fallbackName(email?: string | null) {
  if (!email) {
    return "Workspace Owner";
  }
  return email.split("@")[0];
}

function LoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const configError = getSupabaseClientConfigError();
  const appUrl = typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_APP_URL || "";

  useEffect(() => {
    if (searchParams.get("error") === "email_not_verified") {
      setError("Verify your email address before accessing the dashboard.");
    }
  }, [searchParams]);

  useEffect(() => {
    router.prefetch("/dashboard");
    router.prefetch("/signup");
  }, [router]);

  const ensureProfileRow = async () => {
    const { data, error: userError } = await supabase.auth.getUser();
    if (userError || !data.user) {
      return;
    }

    const response = await fetch("/api/users/create", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-user-id": data.user.id },
      body: JSON.stringify({
        id: data.user.id,
        email: data.user.email,
        fullName:
          typeof data.user.user_metadata?.full_name === "string"
            ? data.user.user_metadata.full_name
            : fallbackName(data.user.email),
        role: "owner",
      }),
    });

    if (response.ok) {
      return;
    }

    const fullName =
      typeof data.user.user_metadata?.full_name === "string"
        ? data.user.user_metadata.full_name
        : fallbackName(data.user.email);

    const withEmail = await supabase.from("users").upsert(
      buildUserProfilePayload({
        id: data.user.id,
        email: data.user.email,
        fullName,
        role: "owner",
        includeEmail: true,
      }),
      { onConflict: "id" },
    );

    if (withEmail.error && isUsersEmailColumnMissing(withEmail.error)) {
      const withoutEmail = await supabase.from("users").upsert(
        buildUserProfilePayload({
          id: data.user.id,
          fullName,
          role: "owner",
          includeEmail: false,
        }),
        { onConflict: "id" },
      );

      if (withoutEmail.error) {
        throw new Error(withoutEmail.error.message || "Failed to create user profile.");
      }
      return;
    }

    if (withEmail.error) {
      throw new Error(withEmail.error.message || "Failed to create user profile.");
    }
  };

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (configError) {
      setError(configError);
      return;
    }

    setLoading(true);
    setError(null);

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (loginError) {
      setError(getAuthMessage(loginError.message));
      setLoading(false);
      return;
    }

    try {
      await ensureProfileRow();
    } catch (profileError) {
      setError(profileError instanceof Error ? profileError.message : "Failed to create user profile.");
      setLoading(false);
      return;
    }

    let context = await loadClientCompanyContext({ forceRefresh: true });
    if (!context?.companyId) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      context = await loadClientCompanyContext({ forceRefresh: true });
    }
    if (context?.companyId) {
      router.replace("/dashboard");
      return;
    }
    router.replace("/signup");
  };

  const handleOAuth = async (provider: OAuthProvider) => {
    if (configError) {
      setError(configError);
      return;
    }

    setLoading(true);
    setError(null);

    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${appUrl}/auth/callback?next=/dashboard`,
      },
    });

    if (oauthError) {
      const message = oauthError.message.includes("Unsupported provider")
        ? `${provider} login is not enabled in the Supabase project currently configured in this app.`
        : oauthError.message;

      setError(message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-7xl items-start px-4 py-8 sm:px-6 sm:py-12 lg:items-center">
        <div className="grid w-full gap-8 lg:grid-cols-2">
          <section className="glass-card p-6 sm:p-8">
            <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LOGIN</p>
            <h1 className="mt-3 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Access your AI command center</h1>
            <p className="mt-3 muted">Monitor conversations, employee performance, integrations, and subscription state.</p>
          </section>

          <section className="glass-card p-6 sm:p-8">
            <form className="space-y-4" onSubmit={handleLogin}>
              <div>
                <label className="mb-1 block text-sm muted">Work email</label>
                <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div>
                <label className="mb-1 block text-sm muted">Password</label>
                <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              {error ? <p className="break-words rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
              <button className="btn-brand w-full px-4 py-3" disabled={loading}>
                {loading ? "Logging in..." : "Login"}
              </button>
            </form>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button onClick={() => void handleOAuth("google")} className="btn-ghost inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold" disabled={loading}>
                <GoogleIcon className="h-4 w-4" />
                Google
              </button>
              <button onClick={() => void handleOAuth("github")} className="btn-ghost inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold" disabled={loading}>
                <GithubIcon className="h-4 w-4" />
                GitHub
              </button>
              <button onClick={() => void handleOAuth("facebook")} className="btn-ghost inline-flex items-center justify-center gap-2 px-4 py-3 font-semibold" disabled={loading}>
                <FacebookIcon className="h-4 w-4" />
                Facebook
              </button>
            </div>

            <p className="mt-5 text-sm muted">
              No account yet?{" "}
              <Link href="/signup" className="font-semibold text-white">
                Create workspace
              </Link>
            </p>
            <Link href="/auth/health" className="mt-3 inline-block text-sm font-semibold text-blue-300 hover:text-blue-200">
              Run Auth Diagnostics
            </Link>
          </section>
        </div>
      </main>
      {loading ? (
        <div className="fixed inset-0 z-[80] bg-[#060b18]/82 px-4 py-6 backdrop-blur-sm">
          <BrandLoader title="Completing Login" subtitle="Securing account and synchronizing workspace profile." centered compact />
        </div>
      ) : null}
    </div>
  );
}

function LoginFallback() {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-7xl items-start px-4 py-8 sm:px-6 sm:py-12 lg:items-center">
        <div className="grid w-full gap-8 lg:grid-cols-2">
          <section className="glass-card p-6 sm:p-8">
            <div className="h-4 w-24 animate-pulse rounded bg-white/10" />
            <div className="mt-4 h-10 w-3/4 animate-pulse rounded bg-white/10" />
            <div className="mt-3 h-4 w-11/12 animate-pulse rounded bg-white/10" />
          </section>
          <section className="glass-card p-6 sm:p-8">
            <div className="h-4 w-28 animate-pulse rounded bg-white/10" />
            <div className="mt-2 h-10 w-full animate-pulse rounded bg-white/10" />
            <div className="mt-4 h-4 w-28 animate-pulse rounded bg-white/10" />
            <div className="mt-2 h-10 w-full animate-pulse rounded bg-white/10" />
            <div className="mt-4 h-11 w-full animate-pulse rounded bg-white/10" />
          </section>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginPageContent />
    </Suspense>
  );
}


