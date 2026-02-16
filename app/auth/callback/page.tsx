"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

function getParam(name: string) {
  if (typeof window === "undefined") {
    return null;
  }
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

function fallbackEmail(id: string, email?: string | null) {
  if (email && email.length > 0) {
    return email;
  }
  return `${id}@wellstreak.local`;
}

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      const nextPath = getParam("next") || "/dashboard";
      const code = getParam("code");

      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          setError(exchangeError.message);
          return;
        }
      }

      const { data: userResult, error: userError } = await supabase.auth.getUser();
      if (userError || !userResult.user) {
        setError(userError?.message || "Authentication session not found.");
        return;
      }

      const user = userResult.user;
      const fullName =
        typeof user.user_metadata?.full_name === "string"
          ? user.user_metadata.full_name
          : user.email?.split("@")[0] || "Workspace Owner";

      await fetch("/api/users/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: user.id,
          email: fallbackEmail(user.id, user.email),
          fullName,
          role: "owner",
        }),
      });

      const { data: profile } = await supabase
        .from("users")
        .select("company_id")
        .eq("id", user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        router.replace("/signup");
        return;
      }

      router.replace(nextPath);
    };

    void handleCallback();
  }, [router]);

  return (
    <div className="min-h-screen grid place-items-center bg-[#070d1b] px-6 py-12 text-white">
      <div className="glass-card w-full max-w-lg p-8 text-center">
        <h1 className="font-[var(--font-space-grotesk)] text-3xl font-bold">Completing sign-in...</h1>
        <p className="mt-2 text-sm muted">Finalizing secure session and workspace context.</p>
        {error ? <p className="mt-5 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
      </div>
    </div>
  );
}
