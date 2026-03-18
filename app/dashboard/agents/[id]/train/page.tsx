"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";

type AgentPayload = {
  agent: {
    id: string;
    display_name: string;
    role_label: string;
    tone: string;
    system_prompt: string;
  };
  profile: {
    company_knowledge?: Record<string, unknown>;
    faqs?: Array<{ question: string; answer: string }>;
    instruction?: string;
    system_prompt?: string;
    behavior_rules?: Record<string, unknown>;
  } | null;
  knowledgeAssets: Array<{
    id: string;
    source_type: string;
    source_ref: string | null;
    title: string | null;
    created_at: string;
  }>;
};

type CoachMessage = {
  id: string;
  sender: "user" | "ai";
  message: string;
  created_at: string;
  customer_identifier: string;
  local?: boolean;
};

type TabKey = "knowledge" | "faq" | "upload" | "instruction" | "coach";

const tabs: Array<{ key: TabKey; label: string }> = [
  { key: "knowledge", label: "Company Knowledge" },
  { key: "faq", label: "FAQs" },
  { key: "upload", label: "Upload Knowledge" },
  { key: "instruction", label: "Instruction to AI" },
  { key: "coach", label: "Coach & Test" },
];

export default function TrainAgentPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const agentId = String(params?.id ?? "");

  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [tab, setTab] = useState<TabKey>("knowledge");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [agentName, setAgentName] = useState("AI Employee");
  const [agentRole, setAgentRole] = useState("Role");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [instruction, setInstruction] = useState("");
  const [tone, setTone] = useState("professional");
  const [companyDescription, setCompanyDescription] = useState("");
  const [productsServices, setProductsServices] = useState("");
  const [pricingStructure, setPricingStructure] = useState("");
  const [policies, setPolicies] = useState("");
  const [faqs, setFaqs] = useState<Array<{ question: string; answer: string }>>([{ question: "", answer: "" }]);
  const [urlInput, setUrlInput] = useState("");
  const [textInput, setTextInput] = useState("");
  const [knowledgeAssets, setKnowledgeAssets] = useState<AgentPayload["knowledgeAssets"]>([]);
  const [coachMode, setCoachMode] = useState<"coach" | "test">("coach");
  const [coachThreadId, setCoachThreadId] = useState("");
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>([]);
  const [coachInput, setCoachInput] = useState("");
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachSending, setCoachSending] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);

  const readFaqCount = useMemo(
    () => faqs.filter((item) => item.question.trim() && item.answer.trim()).length,
    [faqs],
  );

  useEffect(() => {
    const requestedTab = searchParams.get("tab");
    if (requestedTab === "knowledge" || requestedTab === "faq" || requestedTab === "upload" || requestedTab === "instruction" || requestedTab === "coach") {
      setTab(requestedTab);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const context = await loadClientCompanyContext();
      if (!active || !context?.companyId) {
        return;
      }
      setHeaders(buildClientScopeHeaders(context));
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!headers || !agentId) {
      return;
    }

    let active = true;
    const load = async () => {
      setLoading(true);
      const response = await fetch(`/api/agents/${agentId}/train`, { headers });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
        if (!active) {
          return;
        }
        setError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
        setLoading(false);
        return;
      }

      const payload = (await response.json()) as { data: AgentPayload };
      if (!active) {
        return;
      }

      const profile = payload.data.profile;
      const knowledge = (profile?.company_knowledge ?? {}) as Record<string, unknown>;

      setAgentName(payload.data.agent.display_name);
      setAgentRole(payload.data.agent.role_label);
      setTone(
        typeof knowledge.tone === "string" && knowledge.tone
          ? knowledge.tone
          : payload.data.agent.tone || "professional",
      );
      setCompanyDescription((knowledge.companyDescription as string) ?? "");
      setProductsServices((knowledge.productsServices as string) ?? "");
      setPricingStructure((knowledge.pricingStructure as string) ?? "");
      setPolicies((knowledge.policies as string) ?? "");
      setFaqs(
        Array.isArray(profile?.faqs) && profile?.faqs.length > 0
          ? profile.faqs.map((item) => ({
              question: item.question ?? "",
              answer: item.answer ?? "",
            }))
          : [{ question: "", answer: "" }],
      );
      setSystemPrompt(profile?.system_prompt ?? payload.data.agent.system_prompt ?? "");
      setInstruction(profile?.instruction ?? "");
      setKnowledgeAssets(payload.data.knowledgeAssets ?? []);
      setLoading(false);
    };

    void load();
    return () => {
      active = false;
    };
  }, [headers, agentId]);

  useEffect(() => {
    if (!agentId) {
      return;
    }
    const userKey = headers?.["x-user-id"] ?? "owner";
    if (coachMode === "coach") {
      setCoachThreadId(`coach:${agentId}:${userKey}`);
      return;
    }
    setCoachThreadId((prev) => (prev.startsWith("test:") ? prev : `test:${agentId}:${Date.now()}`));
  }, [agentId, coachMode, headers]);

  useEffect(() => {
    if (!headers || !agentId || !coachThreadId) {
      return;
    }

    let active = true;
    const loadCoachHistory = async () => {
      setCoachLoading(true);
      setCoachError(null);
      const params = new URLSearchParams({
        mode: coachMode,
        customerIdentifier: coachThreadId,
        limit: "80",
      });
      const response = await fetch(`/api/agents/${agentId}/coach?${params.toString()}`, { headers });
      if (!active) {
        return;
      }
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
        setCoachError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
        setCoachLoading(false);
        return;
      }
      const payload = (await response.json()) as { data: { messages: CoachMessage[] } };
      setCoachMessages(payload.data.messages ?? []);
      setCoachLoading(false);
    };

    void loadCoachHistory();
    return () => {
      active = false;
    };
  }, [headers, agentId, coachMode, coachThreadId]);

  const saveTraining = async () => {
    if (!headers) {
      return;
    }
    setSaving(true);
    setStatus(null);
    setError(null);

    const response = await fetch(`/api/agents/${agentId}/train`, {
      method: "PUT",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        companyKnowledge: {
          companyDescription,
          productsServices,
          pricingStructure,
          policies,
          tone,
        },
        faqs,
        instruction,
        systemPrompt,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
      setSaving(false);
      return;
    }

    setStatus("Training updates applied.");
    setSaving(false);
  };

  const uploadKnowledge = async (payload: {
    sourceType: "pdf" | "url" | "text";
    title?: string;
    url?: string;
    content?: string;
    fileName?: string;
    fileBase64?: string;
  }) => {
    if (!headers) {
      return;
    }
    setUploading(true);
    setStatus(null);
    setError(null);

    const response = await fetch(`/api/agents/${agentId}/knowledge`, {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(data.error?.message ?? "Something didn't go as expected. Please try again.");
      setUploading(false);
      return;
    }

    const trainRes = await fetch(`/api/agents/${agentId}/train`, { headers });
    if (trainRes.ok) {
      const trainPayload = (await trainRes.json()) as { data: AgentPayload };
      setKnowledgeAssets(trainPayload.data.knowledgeAssets ?? []);
    }
    setStatus("Knowledge added to your AI operations system.");
    setUploading(false);
  };

  const uploadPdf = async (file: File) => {
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : "";
        const [, encoded = ""] = result.split(",");
        resolve(encoded);
      };
      reader.onerror = () => reject(new Error("Failed to read file."));
      reader.readAsDataURL(file);
    });

    await uploadKnowledge({
      sourceType: "pdf",
      title: file.name,
      fileName: file.name,
      fileBase64: base64,
    });
  };

  const uploadPdfs = async (files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }

    const selected = Array.from(files).slice(0, 6);
    if (files.length > 6) {
      setError("You can upload a maximum of 6 PDFs at a time.");
    }

    for (const file of selected) {
      await uploadPdf(file);
    }
  };

  const normalizeKnowledgeUrl = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return "";
    }
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  };

  const sendCoachMessage = async () => {
    if (!headers || !coachThreadId || !coachInput.trim() || coachSending) {
      return;
    }

    const text = coachInput.trim();
    setCoachInput("");
    setCoachSending(true);
    setCoachError(null);

    const now = new Date().toISOString();
    const localUserId = `local-user-${Date.now()}`;
    const localAiId = `local-ai-${Date.now() + 1}`;

    setCoachMessages((prev) => [
      ...prev,
      {
        id: localUserId,
        sender: "user",
        message: text,
        created_at: now,
        customer_identifier: coachThreadId,
        local: true,
      },
      {
        id: localAiId,
        sender: "ai",
        message: "...",
        created_at: now,
        customer_identifier: coachThreadId,
        local: true,
      },
    ]);

    const response = await fetch(`/api/agents/${agentId}/coach`, {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode: coachMode,
        message: text,
        customerIdentifier: coachThreadId,
        platform: "webchat",
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setCoachError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
      setCoachMessages((prev) => prev.filter((item) => item.id !== localAiId));
      setCoachSending(false);
      return;
    }

    const payload = (await response.json()) as { data: { response: string } };
    setCoachMessages((prev) =>
      prev.map((item) =>
        item.id === localAiId
          ? {
              ...item,
              message: payload.data.response,
              local: false,
            }
          : item,
      ),
    );
    setCoachSending(false);
  };

  return (
    <DashboardShell
      title={`Train ${agentName}`}
      description="Upload your business knowledge so your AI understands your services."
    >
      <section className="glass-card p-4 sm:p-6">
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                tab === item.key
                  ? "border-cyan-300/60 bg-cyan-500/20 text-white"
                  : "border-white/20 bg-white/5 text-white/75"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? <div className="mt-4 h-48 animate-pulse rounded-xl bg-white/10" /> : null}

        {!loading && tab === "knowledge" ? (
          <div className="mt-5 grid gap-4">
            <textarea className="input h-24" placeholder="Company description" value={companyDescription} onChange={(event) => setCompanyDescription(event.target.value)} />
            <textarea className="input h-24" placeholder="Products / services" value={productsServices} onChange={(event) => setProductsServices(event.target.value)} />
            <textarea className="input h-24" placeholder="Pricing structure" value={pricingStructure} onChange={(event) => setPricingStructure(event.target.value)} />
            <textarea className="input h-24" placeholder="Policies" value={policies} onChange={(event) => setPolicies(event.target.value)} />
            <select className="input" value={tone} onChange={(event) => setTone(event.target.value)}>
              <option value="professional">Professional</option>
              <option value="friendly">Friendly</option>
              <option value="assertive">Assertive</option>
              <option value="consultative">Consultative</option>
            </select>
          </div>
        ) : null}

        {!loading && tab === "faq" ? (
          <div className="mt-5 space-y-3">
            <p className="text-xs text-cyan-200">Configured FAQs: {readFaqCount}</p>
            {faqs.map((faq, index) => (
              <div key={`faq-${index}`} className="glass-card-soft rounded-xl p-3">
                <input
                  className="input"
                  placeholder={`Question ${index + 1}`}
                  value={faq.question}
                  onChange={(event) =>
                    setFaqs((prev) => prev.map((item, itemIndex) => (itemIndex === index ? { ...item, question: event.target.value } : item)))
                  }
                />
                <textarea
                  className="input mt-2 h-20"
                  placeholder="Answer"
                  value={faq.answer}
                  onChange={(event) =>
                    setFaqs((prev) => prev.map((item, itemIndex) => (itemIndex === index ? { ...item, answer: event.target.value } : item)))
                  }
                />
              </div>
            ))}
            <button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={() => setFaqs((prev) => [...prev, { question: "", answer: "" }])}>
              Add & Activate FAQ
            </button>
          </div>
        ) : null}

        {!loading && tab === "upload" ? (
          <div className="mt-5 space-y-4">
            <article className="glass-card-soft rounded-xl p-3">
              <p className="text-sm font-semibold">PDF Upload</p>
              <input
                className="mt-2 block w-full text-xs"
                type="file"
                accept="application/pdf"
                multiple
                onChange={(event) => {
                  void uploadPdfs(event.target.files);
                }}
              />
              <p className="mt-2 text-xs muted">Upload up to 6 PDFs in one batch.</p>
            </article>

            <article className="glass-card-soft rounded-xl p-3">
              <p className="text-sm font-semibold">URL Scraping</p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input className="input sm:flex-1" placeholder="https://example.com/knowledge" value={urlInput} onChange={(event) => setUrlInput(event.target.value)} />
                <button
                  type="button"
                  className="btn-brand px-4 py-2 text-sm"
                  disabled={uploading || !urlInput.trim()}
                  onClick={() =>
                    void uploadKnowledge({
                      sourceType: "url",
                      url: normalizeKnowledgeUrl(urlInput),
                      title: "Imported URL Knowledge",
                    })
                  }
                >
                  Import URL
                </button>
              </div>
            </article>

            <article className="glass-card-soft rounded-xl p-3">
              <p className="text-sm font-semibold">Text Input</p>
              <textarea className="input mt-2 h-28" value={textInput} onChange={(event) => setTextInput(event.target.value)} placeholder="Paste business knowledge text here..." />
              <button
                type="button"
                className="btn-brand mt-2 px-4 py-2 text-sm"
                disabled={uploading || !textInput.trim()}
                onClick={() =>
                  void uploadKnowledge({
                    sourceType: "text",
                    content: textInput.trim(),
                    title: "Manual Knowledge Block",
                  })
                }
              >
                Apply Changes
              </button>
            </article>

            <article className="glass-card-soft rounded-xl p-3">
              <p className="text-sm font-semibold">Stored Knowledge Assets</p>
              <div className="mt-2 space-y-2">
                {knowledgeAssets.length === 0 ? <p className="text-sm muted">No knowledge assets uploaded yet.</p> : null}
                {knowledgeAssets.map((asset) => (
                  <div key={asset.id} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs">
                    <p className="font-semibold">{asset.title ?? "Untitled"}</p>
                    <p className="muted">{asset.source_type.toUpperCase()} {asset.source_ref ? `| ${asset.source_ref}` : ""}</p>
                  </div>
                ))}
              </div>
            </article>
          </div>
        ) : null}

        {!loading && tab === "instruction" ? (
          <div className="mt-5 grid gap-3">
            <textarea
              className="input h-32"
              placeholder="Describe how this employee should operate inside your business."
              value={instruction}
              onChange={(event) => setInstruction(event.target.value)}
            />
            <textarea
              className="input h-40"
              placeholder="System prompt"
              value={systemPrompt}
              onChange={(event) => setSystemPrompt(event.target.value)}
            />
          </div>
        ) : null}

        {!loading && tab === "coach" ? (
          <div className="mt-5 grid gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  coachMode === "coach"
                    ? "border-cyan-300/60 bg-cyan-500/20 text-white"
                    : "border-white/20 bg-white/5 text-white/75"
                }`}
                onClick={() => setCoachMode("coach")}
              >
                Manager Coaching (Saved)
              </button>
              <button
                type="button"
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  coachMode === "test"
                    ? "border-cyan-300/60 bg-cyan-500/20 text-white"
                    : "border-white/20 bg-white/5 text-white/75"
                }`}
                onClick={() => setCoachMode("test")}
              >
                Live Test (No Memory)
              </button>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="text-xs muted">
                {coachMode === "coach"
                  ? "Coach mode stores manager guidance so this employee improves with your instruction."
                  : "Test mode checks live responses without storing new long-term behavior memory."}
              </p>
              <p className="mt-1 text-[11px] text-cyan-200/90">Thread: {coachThreadId || "initializing..."}</p>
            </div>

            <div className="chat-scroll flex max-h-[420px] min-h-[280px] flex-col gap-2 overflow-y-auto rounded-xl border border-[#2a3f66] bg-[#081227] p-3">
              {coachLoading ? <p className="text-sm muted">Preparing your workspace...</p> : null}
              {!coachLoading && coachMessages.length === 0 ? (
                <div className="text-sm muted">
                  <p>Your AI workforce is ready. Start your first interaction to activate your system.</p>
                  <p className="mt-1 text-xs">Test your AI employee or connect a channel to begin.</p>
                </div>
              ) : null}
              {coachMessages.map((message) => (
                <div
                  key={message.id}
                  className={`max-w-[88%] rounded-xl border px-3 py-2 text-sm break-words ${
                    message.sender === "user"
                      ? "ml-auto border-blue-300/25 bg-blue-500/25 text-blue-100"
                      : "mr-auto border-[#2b436e] bg-[#101d38]"
                  }`}
                >
                  <p>{message.message}</p>
                  <p className="mt-1 text-[10px] muted">{new Date(message.created_at).toLocaleTimeString()}</p>
                </div>
              ))}
            </div>

            {coachError ? (
              <p className="rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {coachError}
              </p>
            ) : null}

            <div className="flex flex-col gap-2 sm:flex-row">
              <textarea
                className="input h-24 sm:flex-1"
                placeholder={
                  coachMode === "coach"
                    ? "Give direct manager instruction for this employee..."
                    : "Ask a real customer scenario to test this employee..."
                }
                value={coachInput}
                onChange={(event) => setCoachInput(event.target.value)}
              />
              <button
                type="button"
                className="btn-brand h-24 w-full px-4 py-2 text-sm sm:w-40"
                disabled={coachSending || !coachInput.trim()}
                onClick={() => void sendCoachMessage()}
              >
                {coachSending ? "Sending..." : coachMode === "coach" ? "Coach Employee" : "Run Test"}
              </button>
            </div>
          </div>
        ) : null}

        {error ? <p className="mt-4 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
        {status ? <p className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{status}</p> : null}

        <button type="button" onClick={() => void saveTraining()} disabled={saving || loading} className="btn-brand mt-5 px-5 py-3 text-sm">
          {saving ? "Setting things up..." : "Apply Changes"}
        </button>
      </section>
    </DashboardShell>
  );
}




