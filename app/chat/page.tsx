"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { SiteHeader } from "@/app/components/site-header";
import { supabase } from "@/lib/supabase";
import { buildClientScopeHeaders, loadClientCompanyContext, type ClientCompanyContext } from "@/lib/client-context";
import type { EmployeeRole, IntegrationPlatform } from "@/lib/types";

type ConversationItem = {
  id: string;
  sender: "user" | "ai";
  message: string;
  created_at: string;
  customer_identifier: string;
};

type UiMessage = ConversationItem & { local?: boolean };

type AgentOption = {
  id: string;
  displayName: string;
  roleKey: string;
  roleLabel: string;
  isActive: boolean;
  status: string;
};

function appendUniqueMessage(prev: UiMessage[], next: UiMessage) {
  if (prev.some((item) => item.id === next.id)) {
    return prev;
  }

  if (!next.local) {
    const duplicateLocalIndex = prev.findIndex(
      (item) =>
        item.local &&
        item.sender === next.sender &&
        item.customer_identifier === next.customer_identifier &&
        item.message.trim() === next.message.trim(),
    );

    if (duplicateLocalIndex !== -1) {
      const copied = [...prev];
      copied.splice(duplicateLocalIndex, 1);
      return [...copied, next];
    }
  }

  return [...prev, next];
}

export default function ChatPage() {
  const [context, setContext] = useState<ClientCompanyContext | null>(null);
  const [platform, setPlatform] = useState<IntegrationPlatform>("webchat");
  const [employeeRole, setEmployeeRole] = useState<EmployeeRole>("sales");
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [customerId, setCustomerId] = useState("visitor-001");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState(false);
  const [agentStatus, setAgentStatus] = useState<"online" | "offline">("online");
  const [error, setError] = useState<string | null>(null);
  const hasLiveEmployee = agents.length > 0;

  const headers = useMemo<Record<string, string> | null>(() => {
    if (!context?.companyId) {
      return null;
    }
    const scopedHeaders = buildClientScopeHeaders(context);
    if (!scopedHeaders) {
      return null;
    }
    return {
      ...scopedHeaders,
      "Content-Type": "application/json",
    };
  }, [context]);

  useEffect(() => {
    const bootstrap = async () => {
      const ctx = await loadClientCompanyContext();
      setContext(ctx);
      if (!ctx?.companyId) {
        setError("Something didn't go as expected. Please complete signup first.");
      }
    };

    void bootstrap();
  }, []);

  useEffect(() => {
    if (!headers) {
      return;
    }

    let active = true;
    const loadAgents = async () => {
      const response = await fetch("/api/agents/list", { headers });
      if (!response.ok) {
        return;
      }
      const payload = (await response.json()) as { data: AgentOption[] };
      if (!active) {
        return;
      }
      const activeAgents = (payload.data ?? []).filter((item) => item.isActive && item.status === "online");
      setAgents(activeAgents);
      setSelectedAgentId((prev) => prev || activeAgents[0]?.id || "");
    };

    void loadAgents();

    return () => {
      active = false;
    };
  }, [headers]);

  useEffect(() => {
    if (!headers) {
      return;
    }

    let active = true;

    const fetchHistory = async () => {
      const response = await fetch("/api/analytics/conversations?limit=80", { headers });
      if (!response.ok) {
        return;
      }
      const payload = (await response.json()) as { data: ConversationItem[] };
      if (!active) {
        return;
      }

      const filtered = payload.data
        .filter((message) => message.customer_identifier === customerId)
        .sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
      setMessages(filtered);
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

          setMessages((prev) =>
            appendUniqueMessage(prev, {
              ...row,
              local: false,
            }),
          );
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [headers, customerId]);

  const sendMessage = async () => {
    if (!input.trim() || !headers || loading) {
      return;
    }

    if (!selectedAgentId) {
      setError("Add & activate at least one AI employee before starting a conversation.");
      return;
    }

    const userMessage = input.trim();
    setInput("");
    setLoading(true);
    setTyping(true);
    setAgentStatus("online");
    setError(null);

    const now = new Date().toISOString();
    const userLocalId = `local-user-${Date.now()}`;
    const aiLocalId = `local-ai-${Date.now() + 1}`;

    setMessages((prev) =>
      appendUniqueMessage(prev, {
        id: userLocalId,
        sender: "user",
        message: userMessage,
        created_at: now,
        customer_identifier: customerId,
        local: true,
      }),
    );

    setMessages((prev) =>
      appendUniqueMessage(prev, {
        id: aiLocalId,
        sender: "ai",
        message: "",
        created_at: now,
        customer_identifier: customerId,
        local: true,
      }),
    );

    const selectedAgent = agents.find((item) => item.id === selectedAgentId);
    if (!selectedAgent) {
      setError("That AI employee is unavailable right now. Please try again.");
      setTyping(false);
      setLoading(false);
      return;
    }
    const requestRole =
      selectedAgent.roleKey === "sales" || selectedAgent.roleKey === "support" || selectedAgent.roleKey === "hr"
        ? (selectedAgent.roleKey as EmployeeRole)
        : employeeRole;

    const response = await fetch("/api/ai/stream", {
      method: "POST",
      headers,
      body: JSON.stringify({
        platform,
        employeeRole: requestRole,
        agentId: selectedAgentId,
        customerIdentifier: customerId,
        message: userMessage,
      }),
    });

    if (!response.ok || !response.body) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
      setTyping(false);
      setLoading(false);
      setAgentStatus("offline");
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let done = false;
    let accumulated = "";

    while (!done) {
      const read = await reader.read();
      done = read.done;
      if (!read.value) {
        continue;
      }
      const chunk = decoder.decode(read.value, { stream: true });
      if (!chunk) {
        continue;
      }
      accumulated += chunk;
      setMessages((prev) =>
        prev.map((item) =>
          item.id === aiLocalId
            ? {
                ...item,
                message: accumulated,
              }
            : item,
        ),
      );
    }

    setTyping(false);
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

            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs">
              <span className={`status-dot ${agentStatus === "online" ? "status-online" : "status-offline"}`} />
              <span>{agentStatus === "online" ? "Agent Online" : "Agent Offline"}</span>
            </div>

            <label className="mt-4 block text-xs muted">Platform</label>
            <select className="input mt-1" value={platform} onChange={(e) => setPlatform(e.target.value as IntegrationPlatform)}>
              <option value="webchat">Website Chat</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="instagram">Instagram</option>
              <option value="facebook">Facebook</option>
              <option value="telegram">Telegram</option>
            </select>

            <label className="mt-3 block text-xs muted">Employee</label>
            <select
              className="input mt-1"
              value={selectedAgentId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedAgentId(nextId);
                const nextAgent = agents.find((item) => item.id === nextId);
                if (nextAgent?.roleKey === "sales" || nextAgent?.roleKey === "support" || nextAgent?.roleKey === "hr") {
                  setEmployeeRole(nextAgent.roleKey);
                }
              }}
            >
              {agents.length === 0 ? <option value="">No active AI employees found</option> : null}
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.displayName} ({agent.roleLabel})
                </option>
              ))}
            </select>

            <label className="mt-3 block text-xs muted">Role Fallback</label>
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
            <div className="chat-scroll flex max-h-[62vh] flex-1 flex-col gap-2 overflow-y-auto rounded-xl border border-[#2a3f66] bg-[#081227] p-3">
              {messages.length === 0 ? <p className="text-sm muted">Your AI workforce is ready. Start your first interaction to activate your system.</p> : null}
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`max-w-[92%] rounded-xl border px-3 py-2 text-sm break-words sm:max-w-[82%] ${
                    message.sender === "user"
                      ? "ml-auto border-blue-300/25 bg-blue-500/25 text-blue-100"
                      : "mr-auto border-[#2b436e] bg-[#101d38]"
                  }`}
                >
                  <p>{message.message || (message.sender === "ai" && typing ? "AI is generating response..." : "")}</p>
                  <p className="mt-1 text-[10px] muted">{new Date(message.created_at).toLocaleTimeString()}</p>
                </div>
              ))}
              {typing ? (
                <div className="mr-auto inline-flex items-center gap-2 rounded-xl border border-[#2b436e] bg-[#101d38] px-3 py-2 text-xs text-white/80">
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="typing-dot" />
                  <span className="ml-1">AI is typing</span>
                </div>
              ) : null}
            </div>

            {error ? <p className="mt-3 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <textarea
                className="input h-24 sm:flex-1"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Start a conversation... your AI will handle it intelligently."
                disabled={!hasLiveEmployee}
              />
              <button onClick={() => void sendMessage()} disabled={loading || !hasLiveEmployee} className="btn-brand h-12 w-full px-4 py-2 text-sm sm:h-24 sm:w-28">
                {loading ? "AI is thinking..." : "Start Now"}
              </button>
            </div>
            {!hasLiveEmployee ? (
              <p className="mt-2 text-xs text-amber-200">
                Chat is locked until you hire and activate at least one AI employee.
              </p>
            ) : null}
          </section>
        </section>
      </main>
    </div>
  );
}



