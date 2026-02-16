"use client";

import { useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import type { EmployeeRole, IntegrationPlatform } from "@/lib/types";

type ChatMessage = {
  sender: "user" | "ai";
  text: string;
};

export default function ChatPage() {
  const [platform, setPlatform] = useState<IntegrationPlatform>("webchat");
  const [employeeRole, setEmployeeRole] = useState<EmployeeRole>("sales");
  const [customerIdentifier, setCustomerIdentifier] = useState("visitor-001");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Replace with authenticated company id from session in production.
  const companyId = "demo-company";

  const send = async () => {
    if (!input.trim()) {
      return;
    }

    setError(null);
    setLoading(true);
    setMessages((prev) => [...prev, { sender: "user", text: input }]);

    const response = await fetch("/api/ai/message", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-company-id": companyId,
      },
      body: JSON.stringify({
        platform,
        employeeRole,
        customerIdentifier,
        message: input,
      }),
    });

    setInput("");

    if (!response.ok) {
      const payload = (await response.json()) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Failed to get AI response.");
      setLoading(false);
      return;
    }

    const payload = (await response.json()) as { data: { response: string } };
    setMessages((prev) => [...prev, { sender: "ai", text: payload.data.response }]);
    setLoading(false);
  };

  return (
    <div className="app-shell min-h-screen">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl px-6 pb-20 pt-10">
        <h1 className="text-4xl font-bold">AI Message Engine</h1>
        <p className="mt-2 text-[var(--ink-muted)]">
          Structured routing by role, platform, and company training data with stored conversation history.
        </p>

        <section className="mt-6 grid gap-6 lg:grid-cols-4">
          <aside className="card p-4 lg:col-span-1">
            <h2 className="font-semibold">Routing Controls</h2>
            <label className="mt-4 block text-sm">Platform</label>
            <select
              value={platform}
              onChange={(event) => setPlatform(event.target.value as IntegrationPlatform)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
            >
              <option value="webchat">Website Chat</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook Messenger</option>
              <option value="telegram">Telegram</option>
            </select>

            <label className="mt-4 block text-sm">Employee Role</label>
            <select
              value={employeeRole}
              onChange={(event) => setEmployeeRole(event.target.value as EmployeeRole)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
            >
              <option value="sales">Sales AI</option>
              <option value="support">Support AI</option>
              <option value="hr">HR AI</option>
            </select>

            <label className="mt-4 block text-sm">Customer Identifier</label>
            <input
              value={customerIdentifier}
              onChange={(event) => setCustomerIdentifier(event.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
            />
          </aside>

          <section className="card flex min-h-[480px] flex-col p-4 lg:col-span-3">
            <div className="flex-1 space-y-3 overflow-y-auto rounded-lg bg-[var(--surface-strong)] p-3">
              {messages.length === 0 ? (
                <p className="text-sm text-[var(--ink-muted)]">
                  Start a conversation. Requests go to `/api/ai/message` and get routed to the selected AI employee.
                </p>
              ) : null}
              {messages.map((message, index) => (
                <div
                  key={`${message.sender}-${index}`}
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                    message.sender === "user"
                      ? "ml-auto bg-[var(--brand)] text-white"
                      : "mr-auto border border-[var(--border)] bg-white"
                  }`}
                >
                  {message.text}
                </div>
              ))}
            </div>
            {error ? <p className="mt-3 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p> : null}
            <div className="mt-3 flex gap-2">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send();
                  }
                }}
                placeholder="Ask your AI employee..."
                className="w-full rounded-lg border border-[var(--border)] bg-white px-3 py-2"
              />
              <button
                onClick={() => void send()}
                disabled={loading}
                className="rounded-lg bg-[var(--brand)] px-4 py-2 font-semibold text-white disabled:opacity-60"
              >
                {loading ? "..." : "Send"}
              </button>
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
