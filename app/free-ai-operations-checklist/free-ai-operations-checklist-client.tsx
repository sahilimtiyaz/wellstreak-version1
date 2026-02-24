"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { SiteHeader } from "@/app/components/site-header";

const BUSINESS_TYPES = [
  "Real Estate",
  "SaaS",
  "E-commerce",
  "Healthcare",
  "Education",
  "Agency/Consulting",
  "Other",
];

export function FreeAiOperationsChecklistClient() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [businessType, setBusinessType] = useState(BUSINESS_TYPES[0]);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (!cleanName || !cleanEmail) {
      setError("Please enter name and email.");
      return;
    }

    const payload = {
      name: cleanName,
      email: cleanEmail,
      businessType,
      submittedAt: new Date().toISOString(),
      source: "free-ai-operations-checklist",
    };

    try {
      const existingRaw = localStorage.getItem("ws_lead_magnet_checklist");
      const existing = existingRaw ? (JSON.parse(existingRaw) as unknown[]) : [];
      const next = Array.isArray(existing) ? [...existing, payload] : [payload];
      localStorage.setItem("ws_lead_magnet_checklist", JSON.stringify(next));
    } catch {
      localStorage.setItem("ws_lead_magnet_checklist_last", JSON.stringify(payload));
    }

    router.push("/#ai-revenue-leakage-audit");
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <section className="glass-card p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">FREE RESOURCE</p>
          <h1 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">
            Free AI Operations Efficiency Checklist
          </h1>
          <p className="mt-3 max-w-2xl text-sm muted sm:text-base">
            Capture your business profile and continue to the AI Revenue Leakage Audit for an immediate operational diagnostic.
          </p>

          <form className="mt-6 space-y-4" onSubmit={onSubmit}>
            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Name</span>
              <input
                className="input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your full name"
              />
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Email</span>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Work email"
              />
            </label>

            <label className="space-y-2">
              <span className="text-xs font-semibold tracking-[0.08em] text-cyan-100">Business Type</span>
              <select
                className="input"
                value={businessType}
                onChange={(event) => setBusinessType(event.target.value)}
              >
                {BUSINESS_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <button type="submit" className="btn-brand w-full px-5 py-3">
              Continue to Revenue Audit
            </button>

            {error ? <p className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
          </form>
        </section>
      </main>
    </div>
  );
}

