"use client";

import { useEffect, useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { loadClientCompanyContext } from "@/lib/client-context";

const faqs = [
  {
    q: "How are AI responses controlled?",
    a: "Well Streak AI uses structured prompts built from your stored company knowledge and role rules.",
  },
  {
    q: "Can we use WhatsApp and Instagram?",
    a: "Website chat is live first, then social channels can be connected from the integrations module.",
  },
  {
    q: "How is company data isolated?",
    a: "Data is organization-scoped with company-bound records and route-level authorization checks.",
  },
];

export default function SupportPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<"general" | "billing" | "technical" | "onboarding" | "integration">("general");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const context = await loadClientCompanyContext();
      if (!active || !context?.companyId) {
        return;
      }
      setHeaders({
        "x-company-id": context.companyId,
        "x-user-id": context.userId,
      });
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const submitTicket = async () => {
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setError("Please complete all fields.");
      return;
    }

    setLoading(true);
    setError(null);
    setStatus(null);

    const response = await fetch("/api/support/tickets", {
      method: "POST",
      headers: {
        ...(headers ?? {}),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        category,
        message: message.trim(),
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Failed to create ticket.");
      setLoading(false);
      return;
    }

    const payload = (await response.json()) as { data: { id: string } };
    setStatus(`Ticket created: ${payload.data.id}`);
    setLoading(false);
    setSubject("");
    setMessage("");
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">SUPPORT</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">Help Center and Support Operations</h1>
          <p className="mt-3 muted">Create support tickets, check FAQs, and route technical issues quickly.</p>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Email Support</h2>
            <p className="mt-2 text-sm muted">support@wellstreakai.com</p>
            <p className="mt-2 text-sm muted">Response SLA: within 24 business hours.</p>
          </article>
          <article className="glass-card p-5">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Ticket Logging</h2>
            <p className="mt-2 text-sm muted">All submissions are stored in real time with ticket IDs for tracking.</p>
          </article>
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-2">
          <article className="glass-card p-6">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Create Support Ticket</h2>
            <div className="mt-4 space-y-3">
              <input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Full name" />
              <input className="input" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Work email" />
              <input className="input" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" />
              <select className="input" value={category} onChange={(event) => setCategory(event.target.value as typeof category)}>
                <option value="general">General</option>
                <option value="technical">Technical</option>
                <option value="integration">Integration</option>
                <option value="billing">Billing</option>
                <option value="onboarding">Onboarding</option>
              </select>
              <textarea className="input h-32" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Describe the issue or request." />
              <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => void submitTicket()} disabled={loading}>
                {loading ? "Submitting..." : "Submit Ticket"}
              </button>
            </div>

            {status ? <p className="mt-3 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{status}</p> : null}
            {error ? <p className="mt-3 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
          </article>

          <article className="glass-card p-6">
            <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Frequently Asked Questions</h2>
            <div className="mt-4 space-y-3">
              {faqs.map((item) => (
                <article key={item.q} className="glass-card-soft rounded-xl p-4">
                  <h3 className="font-semibold">{item.q}</h3>
                  <p className="mt-1 text-sm muted">{item.a}</p>
                </article>
              ))}
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}

