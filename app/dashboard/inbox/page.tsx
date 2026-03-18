"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { FacebookIcon, InstagramIcon, TelegramIcon, WebchatIcon, WhatsappIcon } from "@/app/components/brand-icons";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";

type ConversationListItem = {
  id: string;
  channel: "whatsapp" | "instagram" | "facebook" | "telegram" | "webchat";
  status: "open" | "pending" | "resolved" | "closed";
  aiMode: "active" | "paused" | "human_takeover";
  escalatedToHuman: boolean;
  unreadCount: number;
  lastMessage: string | null;
  lastMessageAt: string | null;
  updatedAt: string;
  contact: {
    id: string;
    name: string | null;
    phone: string | null;
    email: string | null;
    tags: string[];
    leadScore: number;
    purchaseIntent: "unknown" | "low" | "medium" | "high";
    lastSeen: string | null;
  } | null;
  assignedAiEmployee: {
    id: string;
    displayName: string;
    roleLabel: string;
  } | null;
};

type ConversationDetails = {
  id: string;
  channel: "whatsapp" | "instagram" | "facebook" | "telegram" | "webchat";
  status: "open" | "pending" | "resolved" | "closed";
  aiMode: "active" | "paused" | "human_takeover";
  escalatedToHuman: boolean;
  unreadCount: number;
  lastMessage: string | null;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
  contact: {
    id: string;
    name: string | null;
    phone: string | null;
    email: string | null;
    tags: string[];
    lead_score: number;
    purchase_intent: "unknown" | "low" | "medium" | "high";
    notes: string | null;
  } | null;
  assignedAiEmployee: {
    id: string;
    display_name: string;
    role_label: string;
    status: string;
  } | null;
};

type MessageItem = {
  id: string;
  conversationId: string;
  direction: "incoming" | "outgoing" | "system";
  senderType: "customer" | "ai" | "human" | "system";
  senderId: string | null;
  content: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

type AgentOption = {
  id: string;
  displayName: string;
  roleLabel: string;
  status: string;
  isActive: boolean;
};

function formatDate(value: string | null) {
  if (!value) {
    return "N/A";
  }
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

function channelIcon(channel: ConversationListItem["channel"]) {
  switch (channel) {
    case "whatsapp":
      return <WhatsappIcon className="h-4 w-4" />;
    case "instagram":
      return <InstagramIcon className="h-4 w-4" />;
    case "facebook":
      return <FacebookIcon className="h-4 w-4" />;
    case "telegram":
      return <TelegramIcon className="h-4 w-4" />;
    default:
      return <WebchatIcon className="h-4 w-4" />;
  }
}

export default function InboxPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [details, setDetails] = useState<ConversationDetails | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [search, setSearch] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [composer, setComposer] = useState("");
  const [senderType, setSenderType] = useState<"human" | "customer">("human");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [controlState, setControlState] = useState<{
    status: "open" | "pending" | "resolved" | "closed";
    aiMode: "active" | "paused" | "human_takeover";
    escalatedToHuman: boolean;
    assignedAiEmployeeId: string | null;
  } | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);
    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const context = await loadClientCompanyContext();
      if (!active || !context?.companyId) {
        return;
      }
      const nextHeaders = buildClientScopeHeaders(context);
      if (!nextHeaders) {
        return;
      }
      setHeaders(nextHeaders);
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const loadConversations = async (nextHeaders: Record<string, string>, searchValue: string) => {
    setLoadingList(true);
    const params = new URLSearchParams();
    if (searchValue.trim()) {
      params.set("search", searchValue.trim());
    }
    const response = await fetch(`/api/inbox/conversations?${params.toString()}`, {
      headers: nextHeaders,
      cache: "no-store",
    });
    if (!response.ok) {
      setLoadingList(false);
      return;
    }

    const payload = (await response.json().catch(() => null)) as { data?: ConversationListItem[] } | null;
    const list = payload?.data ?? [];
    setConversations(list);
    if (!selectedId && list[0]?.id) {
      setSelectedId(list[0].id);
    } else if (selectedId && !list.some((item) => item.id === selectedId)) {
      setSelectedId(list[0]?.id ?? "");
    }
    setLoadingList(false);
  };

  const loadAgents = async (nextHeaders: Record<string, string>) => {
    const response = await fetch("/api/agents/list", { headers: nextHeaders, cache: "no-store" });
    if (!response.ok) {
      return;
    }
    const payload = (await response.json().catch(() => null)) as
      | {
          data?: Array<{
            id: string;
            displayName: string;
            roleLabel: string;
            status: string;
            isActive: boolean;
          }>;
        }
      | null;
    setAgents(
      (payload?.data ?? []).map((agent) => ({
        id: agent.id,
        displayName: agent.displayName,
        roleLabel: agent.roleLabel,
        status: agent.status,
        isActive: agent.isActive,
      })),
    );
  };

  useEffect(() => {
    if (!headers) {
      return;
    }
    void Promise.all([loadConversations(headers, debouncedSearch), loadAgents(headers)]);
    const interval = setInterval(() => {
      void loadConversations(headers, debouncedSearch);
    }, 5_000);
    return () => clearInterval(interval);
  }, [headers, debouncedSearch]);

  useEffect(() => {
    if (!headers || !selectedId) {
      setDetails(null);
      setMessages([]);
      return;
    }
    let active = true;

    const loadThread = async () => {
      setLoadingThread(true);
      const [detailsRes, messagesRes] = await Promise.all([
        fetch(`/api/inbox/conversations/${selectedId}`, { headers, cache: "no-store" }),
        fetch(`/api/inbox/messages?conversationId=${selectedId}&markRead=1`, { headers, cache: "no-store" }),
      ]);

      if (!active) {
        return;
      }

      if (!detailsRes.ok || !messagesRes.ok) {
        setLoadingThread(false);
        return;
      }

      const detailsPayload = (await detailsRes.json().catch(() => null)) as { data?: ConversationDetails } | null;
      const messagesPayload = (await messagesRes.json().catch(() => null)) as { data?: MessageItem[] } | null;

      const nextDetails = detailsPayload?.data ?? null;
      const nextMessages = messagesPayload?.data ?? [];

      setDetails(nextDetails);
      setMessages(nextMessages);
      if (nextDetails) {
        setControlState({
          status: nextDetails.status,
          aiMode: nextDetails.aiMode,
          escalatedToHuman: nextDetails.escalatedToHuman,
          assignedAiEmployeeId:
            (nextDetails.assignedAiEmployee &&
              ("id" in nextDetails.assignedAiEmployee
                ? (nextDetails.assignedAiEmployee as { id: string }).id
                : null)) ??
            null,
        });
      } else {
        setControlState(null);
      }
      setLoadingThread(false);
    };

    void loadThread();
    return () => {
      active = false;
    };
  }, [headers, selectedId]);

  const filteredConversations = useMemo(() => {
    if (!search.trim()) {
      return conversations;
    }
    const query = search.trim().toLowerCase();
    return conversations.filter((item) => {
      const haystack = `${item.lastMessage ?? ""} ${item.contact?.name ?? ""} ${item.contact?.phone ?? ""} ${item.contact?.email ?? ""}`.toLowerCase();
      return haystack.includes(query);
    });
  }, [conversations, search]);

  const sendMessage = async () => {
    if (!headers || !selectedId || !composer.trim()) {
      return;
    }
    setSending(true);
    setStatus(null);
    setError(null);

    const payload = {
      conversationId: selectedId,
      content: composer.trim(),
      direction: (senderType === "customer" ? "incoming" : "outgoing") as "incoming" | "outgoing",
      senderType,
    };
    const optimisticMessage: MessageItem = {
      id: `optimistic-${Date.now()}`,
      conversationId: selectedId,
      direction: payload.direction,
      senderType,
      senderId: null,
      content: payload.content,
      metadata: { optimistic: true },
      createdAt: new Date().toISOString(),
    };
    const previousMessages = messages;
    const previousConversations = conversations;
    setMessages((prev) => [...prev, optimisticMessage]);
    setConversations((prev) =>
      prev.map((item) =>
        item.id === selectedId
          ? {
              ...item,
              lastMessage: payload.content,
              lastMessageAt: optimisticMessage.createdAt,
              updatedAt: optimisticMessage.createdAt,
            }
          : item,
      ),
    );
    setComposer("");

    const response = await fetch("/api/inbox/messages", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const messagePayload = (await response.json().catch(() => null)) as
        | { error?: { message?: string } }
        | null;
      setError(messagePayload?.error?.message ?? "Something didn't go as expected. Please try again.");
      setMessages(previousMessages);
      setConversations(previousConversations);
      setSending(false);
      return;
    }

    const result = (await response.json().catch(() => null)) as
      | { data?: { deliveredBy?: string; response?: string } }
      | null;
    if (result?.data?.deliveredBy === "ai" && result.data.response) {
      setStatus("Your AI employee responded automatically.");
    } else {
      setStatus("Conversation updated instantly.");
    }
    setSending(false);
    await Promise.all([loadConversations(headers, debouncedSearch), fetch(`/api/inbox/messages?conversationId=${selectedId}&markRead=1`, { headers, cache: "no-store" }).then(async (res) => {
      if (!res.ok) {
        return;
      }
      const payloadRes = (await res.json().catch(() => null)) as { data?: MessageItem[] } | null;
      setMessages(payloadRes?.data ?? []);
    })]);
  };

  const saveControls = async () => {
    if (!headers || !selectedId || !controlState) {
      return;
    }
    setStatus(null);
    setError(null);
    const response = await fetch(`/api/inbox/conversations/${selectedId}`, {
      method: "PATCH",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(controlState),
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(payload?.error?.message ?? "Something didn't go as expected. Please try again.");
      return;
    }
    setStatus("Conversation settings applied.");
    await Promise.all([loadConversations(headers, debouncedSearch), fetch(`/api/inbox/conversations/${selectedId}`, { headers, cache: "no-store" }).then(async (res) => {
      if (!res.ok) {
        return;
      }
      const payload = (await res.json().catch(() => null)) as { data?: ConversationDetails } | null;
      if (payload?.data) {
        setDetails(payload.data);
      }
    })]);
  };

  return (
    <DashboardShell
      title="Inbox"
      description="Unified business conversations across WhatsApp, Instagram, Messenger, Telegram, and website chat."
    >
      <section className="grid gap-4 xl:grid-cols-12">
        <article className="glass-card xl:col-span-4">
          <div className="border-b border-white/10 p-4">
            <h2 className="font-[var(--font-space-grotesk)] text-lg font-bold">Conversations</h2>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search conversations or customer messages"
              className="input mt-3"
            />
            <button
              type="button"
              className="btn-ghost mt-2 px-3 py-1 text-xs"
              onClick={() => headers && void loadConversations(headers, debouncedSearch)}
            >
              Proceed
            </button>
          </div>
          <div className="max-h-[640px] overflow-y-auto p-2">
            {loadingList ? <p className="px-2 py-3 text-sm muted">Preparing your workspace...</p> : null}
            {!loadingList && filteredConversations.length === 0 ? (
              <div className="px-2 py-3 text-sm muted">
                <p>Your AI workforce is ready. Start your first interaction to activate your system.</p>
                <p className="mt-1 text-xs">Test your AI employee or connect a channel to begin.</p>
              </div>
            ) : null}
            {filteredConversations.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`mb-2 w-full rounded-xl border px-3 py-3 text-left transition ${
                  selectedId === item.id
                    ? "border-cyan-300/60 bg-[#12203b]"
                    : "border-white/10 bg-[#0c1529] hover:border-cyan-300/30"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="inline-flex items-center gap-2 text-sm font-semibold">
                    {channelIcon(item.channel)}
                    <span className="truncate">{item.contact?.name ?? "Unknown Contact"}</span>
                  </p>
                  {item.unreadCount > 0 ? (
                    <span className="rounded-full bg-cyan-500/25 px-2 py-0.5 text-[11px] text-cyan-100">{item.unreadCount}</span>
                  ) : null}
                </div>
                <p className="mt-1 line-clamp-1 text-xs text-white/70">{item.lastMessage ?? "No conversation activity yet"}</p>
                <div className="mt-2 flex items-center justify-between text-[11px] text-white/50">
                  <span>{item.status}</span>
                  <span>{formatDate(item.lastMessageAt)}</span>
                </div>
              </button>
            ))}
          </div>
        </article>

        <article className="glass-card flex min-h-[760px] flex-col xl:col-span-5">
          <div className="border-b border-white/10 p-4">
            <h2 className="font-[var(--font-space-grotesk)] text-lg font-bold">Thread</h2>
            {details ? (
              <p className="mt-1 text-xs text-white/70">
                {details.contact?.name ?? "Unknown"} • {details.channel} • {details.aiMode}
              </p>
            ) : (
              <p className="mt-1 text-xs text-white/70">Select a conversation to review your AI workflow in real time.</p>
            )}
          </div>

          <div className="max-h-[560px] flex-1 space-y-3 overflow-y-auto p-4">
            {loadingThread ? <p className="text-sm muted">Preparing your workspace...</p> : null}
            {!loadingThread && messages.length === 0 ? <p className="text-sm muted">Your AI workforce is ready. Start your first interaction to activate your system.</p> : null}
            {messages.map((message) => (
              <div
                key={message.id}
                className={`max-w-[90%] rounded-xl border px-3 py-2 text-sm ${
                  message.senderType === "customer"
                    ? "border-cyan-300/35 bg-[#0d2242]"
                    : message.senderType === "ai"
                      ? "ml-auto border-emerald-300/30 bg-[#0f2a21]"
                      : "ml-auto border-white/20 bg-[#1a2438]"
                }`}
              >
                <p className="text-[11px] uppercase tracking-[0.08em] text-white/60">{message.senderType}</p>
                <p className="mt-1 whitespace-pre-wrap">{message.content}</p>
                <p className="mt-1 text-[11px] text-white/50">{formatDate(message.createdAt)}</p>
              </div>
            ))}
          </div>

          <div className="border-t border-white/10 p-4">
            <div className="flex gap-2">
              <select
                className="input max-w-[170px]"
                value={senderType}
                onChange={(event) => setSenderType(event.target.value as "human" | "customer")}
              >
                <option value="human">Human reply</option>
                <option value="customer">Simulate customer</option>
              </select>
              <input
                className="input flex-1"
                value={composer}
                onChange={(event) => setComposer(event.target.value)}
                placeholder={senderType === "customer" ? "Simulate an inbound customer message..." : "Start a conversation... your AI will handle it intelligently."}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void sendMessage();
                  }
                }}
              />
              <button type="button" className="btn-brand px-4 py-2 text-sm" disabled={sending || !selectedId} onClick={() => void sendMessage()}>
                {sending ? "AI is thinking..." : "Start Now"}
              </button>
            </div>
            {status ? <p className="mt-2 text-xs text-emerald-300">{status}</p> : null}
            {error ? <p className="mt-2 text-xs text-red-300">{error}</p> : null}
          </div>
        </article>

        <article className="glass-card xl:col-span-3">
          <div className="border-b border-white/10 p-4">
            <h2 className="font-[var(--font-space-grotesk)] text-lg font-bold">Conversation Control</h2>
            <p className="mt-1 text-xs text-white/70">AI operates only within your business context. Manage assignment, escalation, and live status here.</p>
          </div>
          <div className="space-y-3 p-4">
            {!details || !controlState ? <p className="text-sm muted">Select a conversation to activate controls.</p> : null}
            {details && controlState ? (
              <>
                <label className="text-xs text-white/75">Status</label>
                <select
                  className="input"
                  value={controlState.status}
                  onChange={(event) =>
                    setControlState((prev) =>
                      prev ? { ...prev, status: event.target.value as ConversationDetails["status"] } : prev,
                    )
                  }
                >
                  <option value="open">Open</option>
                  <option value="pending">Pending</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>

                <label className="text-xs text-white/75">AI Mode</label>
                <select
                  className="input"
                  value={controlState.aiMode}
                  onChange={(event) =>
                    setControlState((prev) =>
                      prev ? { ...prev, aiMode: event.target.value as ConversationDetails["aiMode"] } : prev,
                    )
                  }
                >
                  <option value="active">Active</option>
                  <option value="paused">Paused</option>
                  <option value="human_takeover">Human takeover</option>
                </select>

                <label className="text-xs text-white/75">Assigned AI Employee</label>
                <select
                  className="input"
                  value={controlState.assignedAiEmployeeId ?? ""}
                  onChange={(event) =>
                    setControlState((prev) =>
                      prev
                        ? {
                            ...prev,
                            assignedAiEmployeeId: event.target.value ? event.target.value : null,
                          }
                        : prev,
                    )
                  }
                >
                  <option value="">Unassigned</option>
                  {agents
                    .filter((agent) => agent.isActive)
                    .map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.displayName} ({agent.roleLabel})
                      </option>
                    ))}
                </select>

                <label className="flex items-center gap-2 text-xs text-white/75">
                  <input
                    type="checkbox"
                    checked={controlState.escalatedToHuman}
                    onChange={(event) =>
                      setControlState((prev) =>
                        prev ? { ...prev, escalatedToHuman: event.target.checked } : prev,
                      )
                    }
                  />
                  Escalate to human
                </label>

                <button type="button" className="btn-brand w-full px-4 py-2 text-sm" onClick={() => void saveControls()}>
                  Apply Changes
                </button>

                <div className="rounded-xl border border-white/15 bg-[#0d172b] p-3 text-xs text-white/75">
                  <p><strong>Contact:</strong> {details.contact?.name ?? "Unknown"}</p>
                  <p><strong>Phone:</strong> {details.contact?.phone ?? "N/A"}</p>
                  <p><strong>Email:</strong> {details.contact?.email ?? "N/A"}</p>
                  <p><strong>Lead Score:</strong> {details.contact?.lead_score ?? 0}</p>
                  <p><strong>Intent:</strong> {details.contact?.purchase_intent ?? "unknown"}</p>
                  <p><strong>Last Message:</strong> {formatDate(details.lastMessageAt)}</p>
                </div>
              </>
            ) : null}
          </div>
        </article>
      </section>
    </DashboardShell>
  );
}
