"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { supabase } from "@/lib/supabase";

function getAuthMessage(message: string) {
  if (message.toLowerCase().includes("email not confirmed")) {
    return "Email not verified yet. Check your inbox/spam for the verification link, then log in.";
  }

  if (message.toLowerCase().includes("invalid login credentials")) {
    return "Invalid email or password.";
  }

  return message;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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

    router.push("/dashboard");
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError(null);

    const { error: googleError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${appUrl}/auth/callback?next=/dashboard`,
      },
    });

    if (googleError) {
      const message = googleError.message.includes("Unsupported provider")
        ? "Google login is disabled in Supabase. Enable Google provider in Supabase Auth > Providers and add redirect URL: " +
          `${appUrl}/auth/callback`
        : googleError.message;

      setError(message);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-7xl items-center px-6 py-14">
        <div className="grid w-full gap-8 lg:grid-cols-2">
          <section className="glass-card p-8">
            <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">LOGIN</p>
            <h1 className="mt-3 font-[var(--font-space-grotesk)] text-4xl font-bold">Access your AI command center</h1>
            <p className="mt-3 muted">Monitor conversations, employee performance, integrations, and subscription state.</p>
          </section>

          <section className="glass-card p-8">
            <form className="space-y-4" onSubmit={handleLogin}>
              <div>
                <label className="mb-1 block text-sm muted">Work email</label>
                <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div>
                <label className="mb-1 block text-sm muted">Password</label>
                <input
                  className="input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              {error ? <p className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
              <button className="btn-brand w-full px-4 py-3" disabled={loading}>
                {loading ? "Logging in..." : "Login"}
              </button>
            </form>
            <button onClick={handleGoogle} className="btn-ghost mt-3 w-full px-4 py-3 font-semibold" disabled={loading}>
              Continue with Google
            </button>
            <p className="mt-5 text-sm muted">
              No account yet?{" "}
              <Link href="/signup" className="font-semibold text-white">
                Create workspace
              </Link>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
