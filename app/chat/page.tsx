"use client";

import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { supabase } from "@/lib/supabase";
import { loadClientCompanyContext, type ClientCompanyContext } from "@/lib/client-context";
import type { EmployeeRole, IntegrationPlatform } from "@/lib/types";

type ConversationItem = {
  id: string;
  sender: "user" | "ai";
  message: string;
  created_at: string;
  customer_identifier: string;
};

export default function ChatPage() {
  const [context, setContext] = useState<ClientCompanyContext | null>(null);
  const [platform, setPlatform] = useState<IntegrationPlatform>("webchat");
  const [employeeRole, setEmployeeRole] = useState<EmployeeRole>("sales");
  const [customerId, setCustomerId] = useState("visitor-001");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const headers = useMemo(() => {
    if (!context?.companyId) {
      return null;
    }
    return {
      "x-company-id": context.companyId,
      "x-user-id": context.userId,
      "Content-Type": "application/json",
    };
  }, [context]);

  useEffect(() => {
    const bootstrap = async () => {
      const ctx = await loadClientCompanyContext();
      setContext(ctx);
      if (!ctx?.companyId) {
        setError("No company context found. Complete signup first.");
      }
    };

    void bootstrap();
  }, []);

  useEffect(() => {
    if (!headers) {
      return;
    }

    let active = true;

    const fetchHistory = async () => {
      const response = await fetch("/api/analytics/conversations?limit=40", { headers });
      if (!response.ok) {
        return;
      }
      const payload = (await response.json()) as { data: ConversationItem[] };
      if (!active) {
        return;
      }
      const filtered = payload.data.filter((message) => message.customer_identifier === customerId);
      setMessages(filtered.reverse());
    };

    void fetchHistory();

    const channel = supabase
      .channel(`chat-${headers["x-company-id"]}-${customerId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "conversations",
          filter: `company_id=eq.${headers["x-company-id"]}`,
        },
        (payload) => {
          const row = payload.new as ConversationItem;
          if (row.customer_identifier !== customerId) {
            return;
          }
          setMessages((prev) => [...prev, row]);
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [headers, customerId]);

  const sendMessage = async () => {
    if (!input.trim() || !headers) {
      return;
    }

    setLoading(true);
    setError(null);

    const response = await fetch("/api/ai/message", {
      method: "POST",
      headers,
      body: JSON.stringify({
        platform,
        employeeRole,
        customerIdentifier: customerId,
        message: input,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json()) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Failed to send message.");
      setLoading(false);
      return;
    }

    setInput("");
    setLoading(false);
  };

  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="grid gap-4 lg:grid-cols-4">
          <aside className="glass-card p-4 sm:p-5 lg:col-span-1">
            <p className="text-xs font-semibold tracking-[0.15em] text-blue-300">ROUTING</p>
            <h1 className="mt-2 font-[var(--font-space-grotesk)] text-2xl font-bold">AI Chat Engine</h1>

            <label className="mt-4 block text-xs muted">Platform</label>
            <select className="input mt-1" value={platform} onChange={(e) => setPlatform(e.target.value as IntegrationPlatform)}>
              <option value="webchat">Website Chat</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
              <option value="telegram">Telegram</option>
            </select>

            <label className="mt-3 block text-xs muted">Employee</label>
            <select className="input mt-1" value={employeeRole} onChange={(e) => setEmployeeRole(e.target.value as EmployeeRole)}>
              <option value="sales">Sales AI</option>
              <option value="support">Support AI</option>
              <option value="hr">HR AI</option>
            </select>

            <label className="mt-3 block text-xs muted">Customer ID</label>
            <input className="input mt-1" value={customerId} onChange={(e) => setCustomerId(e.target.value)} />

            {context?.companyId ? <p className="mt-4 text-xs muted">Company: {context.companyId}</p> : null}
          </aside>

          <section className="glass-card flex min-h-[440px] flex-col p-4 sm:min-h-[520px] md:min-h-[640px] lg:col-span-3">
            <div className="flex max-h-[62vh] flex-1 space-y-2 overflow-y-auto rounded-xl border border-[#2a3f66] bg-[#081227] p-3">
              {messages.length === 0 ? <p className="text-sm muted">No messages yet. Start a conversation.</p> : null}
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`max-w-[92%] rounded-xl px-3 py-2 text-sm break-words sm:max-w-[82%] ${
                    message.sender === "user"
                      ? "ml-auto bg-blue-500/25 text-blue-100 border border-blue-300/25"
                      : "mr-auto bg-[#101d38] border border-[#2b436e]"
                  }`}
                >
                  <p>{message.message}</p>
                  <p className="mt-1 text-[10px] muted">{new Date(message.created_at).toLocaleTimeString()}</p>
                </div>
              ))}
            </div>

            {error ? <p className="mt-3 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <textarea
                className="input h-24 sm:flex-1"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask WellStreak AI..."
              />
              <button onClick={() => void sendMessage()} disabled={loading} className="btn-brand h-12 w-full px-4 py-2 text-sm sm:h-24 sm:w-28">
                {loading ? "..." : "Send"}
              </button>
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}
