"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";

type ContactListItem = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  channelOrigin: "whatsapp" | "instagram" | "facebook" | "telegram" | "webchat";
  tags: string[];
  leadScore: number;
  purchaseIntent: "unknown" | "low" | "medium" | "high";
  notes: string;
  firstSeen: string;
  lastSeen: string;
  createdAt: string;
  updatedAt: string;
};

type ContactDetails = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  channelOrigin: string;
  tags: string[];
  leadScore: number;
  purchaseIntent: "unknown" | "low" | "medium" | "high";
  notes: string;
  firstSeen: string;
  lastSeen: string;
  metadata: Record<string, unknown>;
  conversations: Array<{
    id: string;
    channel: string;
    status: string;
    aiMode: string;
    escalatedToHuman: boolean;
    lastMessage: string | null;
    lastMessageAt: string | null;
    updatedAt: string;
  }>;
  recentMessages: Array<{
    id: string;
    conversationId: string;
    direction: string;
    senderType: string;
    content: string;
    createdAt: string;
  }>;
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

function intentClass(intent: ContactListItem["purchaseIntent"]) {
  if (intent === "high") {
    return "text-emerald-300";
  }
  if (intent === "medium") {
    return "text-amber-300";
  }
  if (intent === "low") {
    return "text-blue-300";
  }
  return "text-white/70";
}

export default function ContactsPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [contacts, setContacts] = useState<ContactListItem[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [details, setDetails] = useState<ContactDetails | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [search, setSearch] = useState("");
  const [editingNotes, setEditingNotes] = useState("");
  const [editingTags, setEditingTags] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const loadContacts = async (nextHeaders: Record<string, string>, searchValue: string) => {
    setLoadingList(true);
    const params = new URLSearchParams();
    if (searchValue.trim()) {
      params.set("search", searchValue.trim());
    }
    const response = await fetch(`/api/contacts?${params.toString()}`, {
      headers: nextHeaders,
      cache: "no-store",
    });
    if (!response.ok) {
      setLoadingList(false);
      return;
    }
    const payload = (await response.json().catch(() => null)) as { data?: ContactListItem[] } | null;
    const next = payload?.data ?? [];
    setContacts(next);
    if (!selectedId && next[0]?.id) {
      setSelectedId(next[0].id);
    } else if (selectedId && !next.some((item) => item.id === selectedId)) {
      setSelectedId(next[0]?.id ?? "");
    }
    setLoadingList(false);
  };

  useEffect(() => {
    if (!headers) {
      return;
    }
    void loadContacts(headers, search);
    const interval = setInterval(() => {
      void loadContacts(headers, search);
    }, 20_000);
    return () => clearInterval(interval);
  }, [headers]);

  useEffect(() => {
    if (!headers || !selectedId) {
      setDetails(null);
      return;
    }
    let active = true;
    const loadDetails = async () => {
      setLoadingDetails(true);
      const response = await fetch(`/api/contacts/${selectedId}`, {
        headers,
        cache: "no-store",
      });
      if (!active) {
        return;
      }
      if (!response.ok) {
        setLoadingDetails(false);
        return;
      }
      const payload = (await response.json().catch(() => null)) as { data?: ContactDetails } | null;
      const contact = payload?.data ?? null;
      setDetails(contact);
      setEditingNotes(contact?.notes ?? "");
      setEditingTags((contact?.tags ?? []).join(", "));
      setLoadingDetails(false);
    };
    void loadDetails();
    return () => {
      active = false;
    };
  }, [headers, selectedId]);

  const filteredContacts = useMemo(() => {
    if (!search.trim()) {
      return contacts;
    }
    const needle = search.trim().toLowerCase();
    return contacts.filter((contact) => {
      const haystack = `${contact.name} ${contact.phone ?? ""} ${contact.email ?? ""} ${contact.tags.join(" ")}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [contacts, search]);

  const saveProfile = async () => {
    if (!headers || !details?.id) {
      return;
    }
    setStatus(null);
    setError(null);

    const payload = {
      notes: editingNotes,
      tags: editingTags
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    };
    const response = await fetch(`/api/contacts/${details.id}`, {
      method: "PATCH",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const result = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
      setError(result?.error?.message ?? "Failed to update contact.");
      return;
    }

    setStatus("Contact profile updated.");
    await Promise.all([loadContacts(headers, search), fetch(`/api/contacts/${details.id}`, { headers, cache: "no-store" }).then(async (res) => {
      if (!res.ok) {
        return;
      }
      const payloadRes = (await res.json().catch(() => null)) as { data?: ContactDetails } | null;
      if (payloadRes?.data) {
        setDetails(payloadRes.data);
      }
    })]);
  };

  return (
    <DashboardShell
      title="Contacts"
      description="Customer intelligence CRM with lead score, intent profile, tags, and conversation memory."
    >
      <section className="grid gap-4 xl:grid-cols-12">
        <article className="glass-card xl:col-span-4">
          <div className="border-b border-white/10 p-4">
            <h2 className="font-[var(--font-space-grotesk)] text-lg font-bold">Contact Directory</h2>
            <input
              className="input mt-3"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, phone, email"
            />
            <button type="button" className="btn-ghost mt-2 px-3 py-1 text-xs" onClick={() => headers && void loadContacts(headers, search)}>
              Refresh
            </button>
          </div>
          <div className="max-h-[680px] overflow-y-auto p-2">
            {loadingList ? <p className="px-2 py-3 text-sm muted">Loading contacts...</p> : null}
            {!loadingList && filteredContacts.length === 0 ? <p className="px-2 py-3 text-sm muted">No contacts found.</p> : null}
            {filteredContacts.map((contact) => (
              <button
                type="button"
                key={contact.id}
                onClick={() => setSelectedId(contact.id)}
                className={`mb-2 w-full rounded-xl border px-3 py-3 text-left ${
                  selectedId === contact.id
                    ? "border-cyan-300/60 bg-[#12203b]"
                    : "border-white/10 bg-[#0c1529] hover:border-cyan-300/30"
                }`}
              >
                <p className="truncate text-sm font-semibold">{contact.name}</p>
                <p className="mt-1 truncate text-[11px] text-white/70">{contact.phone ?? contact.email ?? "No identifier"}</p>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className={intentClass(contact.purchaseIntent)}>{contact.purchaseIntent}</span>
                  <span className="text-cyan-200">Score {contact.leadScore}</span>
                </div>
              </button>
            ))}
          </div>
        </article>

        <article className="glass-card xl:col-span-8">
          <div className="border-b border-white/10 p-4">
            <h2 className="font-[var(--font-space-grotesk)] text-lg font-bold">Contact Profile</h2>
            <p className="mt-1 text-xs text-white/70">Lead intelligence, channels, history, and AI insights.</p>
          </div>

          <div className="space-y-4 p-4">
            {loadingDetails ? <p className="text-sm muted">Loading profile...</p> : null}
            {!loadingDetails && !details ? <p className="text-sm muted">Select a contact to view details.</p> : null}
            {details ? (
              <>
                <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <Metric title="Lead Score" value={details.leadScore} />
                  <Metric title="Purchase Intent" value={details.purchaseIntent} />
                  <Metric title="Conversations" value={details.conversations.length} />
                  <Metric title="Recent Messages" value={details.recentMessages.length} />
                </section>

                <section className="grid gap-4 lg:grid-cols-2">
                  <article className="rounded-xl border border-white/10 bg-[#0c1529] p-4">
                    <h3 className="text-sm font-semibold">Identity</h3>
                    <p className="mt-2 text-sm">{details.name}</p>
                    <p className="mt-1 text-xs text-white/70">Phone: {details.phone ?? "N/A"}</p>
                    <p className="mt-1 text-xs text-white/70">Email: {details.email ?? "N/A"}</p>
                    <p className="mt-1 text-xs text-white/70">Origin: {details.channelOrigin}</p>
                    <p className="mt-1 text-xs text-white/70">First Seen: {formatDate(details.firstSeen)}</p>
                    <p className="mt-1 text-xs text-white/70">Last Seen: {formatDate(details.lastSeen)}</p>
                  </article>

                  <article className="rounded-xl border border-white/10 bg-[#0c1529] p-4">
                    <h3 className="text-sm font-semibold">AI Insights</h3>
                    <p className="mt-2 text-xs text-white/70">
                      Intent signal:{" "}
                      <span className={intentClass(details.purchaseIntent)}>{details.purchaseIntent}</span>
                    </p>
                    <p className="mt-1 text-xs text-white/70">
                      Suggested next action:{" "}
                      {details.leadScore >= 75
                        ? "High purchase probability. Offer direct close CTA."
                        : details.leadScore >= 45
                          ? "Warm lead. Send proof/case study and ask one qualifier question."
                          : "Nurture with educational value and re-qualify intent."}
                    </p>
                    <p className="mt-2 text-xs text-white/60">Tags are auto-updated from message analysis.</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {details.tags.length === 0 ? <span className="text-xs text-white/50">No tags yet</span> : null}
                      {details.tags.map((tag) => (
                        <span key={tag} className="rounded-full border border-cyan-300/30 px-2 py-0.5 text-[11px] text-cyan-100">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </article>
                </section>

                <section className="grid gap-4 lg:grid-cols-2">
                  <article className="rounded-xl border border-white/10 bg-[#0c1529] p-4">
                    <h3 className="text-sm font-semibold">Profile Controls</h3>
                    <label className="mt-2 block text-xs text-white/70">Tags (comma separated)</label>
                    <input
                      className="input mt-1"
                      value={editingTags}
                      onChange={(event) => setEditingTags(event.target.value)}
                    />
                    <label className="mt-3 block text-xs text-white/70">Notes</label>
                    <textarea
                      className="input mt-1 min-h-[120px]"
                      value={editingNotes}
                      onChange={(event) => setEditingNotes(event.target.value)}
                      placeholder="Add internal CRM notes..."
                    />
                    <button type="button" className="btn-brand mt-3 px-4 py-2 text-sm" onClick={() => void saveProfile()}>
                      Save Contact Profile
                    </button>
                    {status ? <p className="mt-2 text-xs text-emerald-300">{status}</p> : null}
                    {error ? <p className="mt-2 text-xs text-red-300">{error}</p> : null}
                  </article>

                  <article className="rounded-xl border border-white/10 bg-[#0c1529] p-4">
                    <h3 className="text-sm font-semibold">Conversation Memory</h3>
                    <div className="mt-2 max-h-[280px] space-y-2 overflow-y-auto">
                      {details.recentMessages.length === 0 ? (
                        <p className="text-xs text-white/60">No message history yet.</p>
                      ) : null}
                      {details.recentMessages.slice(0, 80).map((message) => (
                        <div key={message.id} className="rounded-lg border border-white/10 bg-[#121f38] px-3 py-2">
                          <p className="text-[11px] uppercase text-white/60">{message.senderType}</p>
                          <p className="mt-1 text-xs">{message.content}</p>
                          <p className="mt-1 text-[10px] text-white/50">{formatDate(message.createdAt)}</p>
                        </div>
                      ))}
                    </div>
                  </article>
                </section>
              </>
            ) : null}
          </div>
        </article>
      </section>
    </DashboardShell>
  );
}

function Metric(props: { title: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-white/10 bg-[#0c1529] p-3">
      <p className="text-xs text-white/65">{props.title}</p>
      <p className="mt-1 font-[var(--font-space-grotesk)] text-2xl font-bold">{props.value}</p>
    </div>
  );
}

