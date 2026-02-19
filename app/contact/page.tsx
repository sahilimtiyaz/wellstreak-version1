"use client";

import { useState } from "react";
import { SiteHeader } from "@/app/components/site-header";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      setError("All fields are required.");
      return;
    }

    setLoading(true);
    setError(null);
    setStatus(null);

    const response = await fetch("/api/support/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
        category: "general",
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Failed to submit contact request.");
      setLoading(false);
      return;
    }

    setStatus("Message submitted. Our team will respond shortly.");
    setLoading(false);
    setSubject("");
    setMessage("");
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-5 sm:p-7">
          <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">CONTACT</p>
          <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-4xl">
            Contact Well Streak
          </h1>
          <p className="mt-2 text-sm muted">
            For enterprise sales, compliance requests, or product support: support@wellstreakai.com
          </p>
        </section>

        <section className="mt-6 glass-card p-5 sm:p-6">
          <div className="grid gap-3">
            <input className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Full name" />
            <input className="input" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Work email" />
            <input className="input" value={subject} onChange={(event) => setSubject(event.target.value)} placeholder="Subject" />
            <textarea className="input h-32" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="How can we help?" />
            <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => void submit()} disabled={loading}>
              {loading ? "Sending..." : "Send Message"}
            </button>
          </div>
          {status ? <p className="mt-3 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{status}</p> : null}
          {error ? <p className="mt-3 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
        </section>
      </main>
    </div>
  );
}

