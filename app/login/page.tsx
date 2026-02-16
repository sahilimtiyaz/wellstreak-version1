"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const { error: loginError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (loginError) {
      setError(loginError.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
  };

  const handleGoogle = async () => {
    const { error: googleError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });
    if (googleError) {
      setError(googleError.message);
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
            <button onClick={handleGoogle} className="btn-ghost mt-3 w-full px-4 py-3 font-semibold">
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
