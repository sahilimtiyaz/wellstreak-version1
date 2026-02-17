"use client";

export const dynamic = "force-dynamic";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { supabase } from "@/lib/supabase";

type ProviderName = "google" | "github" | "facebook";

type ProviderResult = {
  provider: ProviderName;
  ok: boolean;
  message: string;
};

function extractProjectRef(url?: string) {
  if (!url) {
    return "unknown";
  }
  try {
    const parsed = new URL(url);
    return parsed.hostname.split(".")[0] ?? "unknown";
  } catch {
    return "invalid-url";
  }
}

export default function AuthHealthPage() {
  const [checking, setChecking] = useState(false);
  const [sessionStatus, setSessionStatus] = useState<string>("Not checked");
  const [providerResults, setProviderResults] = useState<ProviderResult[]>([]);

  const appUrl = useMemo(() => {
    if (typeof window !== "undefined") {
      return window.location.origin;
    }
    return process.env.NEXT_PUBLIC_APP_URL ?? "";
  }, []);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const projectRef = extractProjectRef(supabaseUrl);
  const callbackUrl = `${appUrl}/auth/callback`;

  const checkSession = async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      setSessionStatus(`Session check failed: ${error.message}`);
      return;
    }
    setSessionStatus(data.session ? "Session active" : "No active session");
  };

  const checkProvider = async (provider: ProviderName): Promise<ProviderResult> => {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${callbackUrl}?next=/dashboard`,
        skipBrowserRedirect: true,
      },
    });

    if (error) {
      return {
        provider,
        ok: false,
        message: error.message,
      };
    }

    return {
      provider,
      ok: true,
      message: data?.url ? "Enabled (OAuth URL generated)" : "Likely enabled",
    };
  };

  const runProviderChecks = async () => {
    setChecking(true);
    const providers: ProviderName[] = ["google", "github", "facebook"];
    const results = await Promise.all(providers.map((provider) => checkProvider(provider)));
    setProviderResults(results);
    setChecking(false);
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">AUTH HEALTH</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Authentication Diagnostics</h1>
          <p className="mt-3 muted">
            This page validates the exact Supabase project your app is connected to and checks OAuth provider readiness.
          </p>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">Connection Context</h2>
            <div className="mt-3 space-y-2 text-sm">
              <p className="break-all"><span className="muted">Supabase URL:</span> {supabaseUrl || "Missing"}</p>
              <p><span className="muted">Project Ref:</span> {projectRef}</p>
              <p className="break-all"><span className="muted">App URL:</span> {appUrl || "Missing"}</p>
              <p className="break-all"><span className="muted">Callback URL:</span> {callbackUrl}</p>
            </div>
          </article>

          <article className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">Session Check</h2>
            <p className="mt-3 text-sm muted">{sessionStatus}</p>
            <button onClick={() => void checkSession()} className="btn-brand mt-4 px-4 py-2 text-sm">
              Check Session
            </button>
          </article>
        </section>

        <section className="mt-6 glass-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold sm:text-2xl">OAuth Provider Check</h2>
            <button onClick={() => void runProviderChecks()} disabled={checking} className="btn-brand px-4 py-2 text-sm">
              {checking ? "Checking..." : "Run Provider Checks"}
            </button>
          </div>

          <div className="mt-4 space-y-2">
            {providerResults.length === 0 ? <p className="text-sm muted">No checks run yet.</p> : null}
            {providerResults.map((result) => (
              <div key={result.provider} className="glass-card-soft rounded-xl p-3 text-sm">
                <p className="font-semibold uppercase">{result.provider}</p>
                <p className={result.ok ? "text-emerald-300" : "text-rose-300"}>{result.ok ? "Enabled" : "Not enabled"}</p>
                <p className="muted">{result.message}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6 glass-card p-5 text-sm">
          <h3 className="font-semibold">Required Supabase/Auth Setup</h3>
          <ol className="mt-3 list-decimal space-y-1 pl-5 muted">
            <li>Enable providers in Supabase project ref shown above.</li>
            <li>Add callback URL: {callbackUrl}</li>
            <li>Set Site URL to your current app domain.</li>
            <li>Ensure provider app callback points to: https://{projectRef}.supabase.co/auth/v1/callback</li>
          </ol>
          <div className="mt-4">
            <Link href="/login" className="btn-ghost inline-flex px-4 py-2 text-sm font-semibold">
              Back to Login
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}


