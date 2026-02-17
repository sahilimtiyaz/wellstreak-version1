"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { loadClientCompanyContext } from "@/lib/client-context";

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

type TabKey = "knowledge" | "faq" | "upload" | "instruction";

const tabs: Array<{ key: TabKey; label: string }> = [
  { key: "knowledge", label: "Company Knowledge" },
  { key: "faq", label: "FAQs" },
  { key: "upload", label: "Upload Knowledge" },
  { key: "instruction", label: "Instruction to AI" },
];

export default function TrainAgentPage() {
  const params = useParams<{ id: string }>();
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

  const readFaqCount = useMemo(
    () => faqs.filter((item) => item.question.trim() && item.answer.trim()).length,
    [faqs],
  );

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
        setError(payload.error?.message ?? "Failed to load training profile.");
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
      setError(payload.error?.message ?? "Failed to save training profile.");
      setSaving(false);
      return;
    }

    setStatus("Training profile saved.");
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
      setError(data.error?.message ?? "Knowledge upload failed.");
      setUploading(false);
      return;
    }

    const trainRes = await fetch(`/api/agents/${agentId}/train`, { headers });
    if (trainRes.ok) {
      const trainPayload = (await trainRes.json()) as { data: AgentPayload };
      setKnowledgeAssets(trainPayload.data.knowledgeAssets ?? []);
    }
    setStatus("Knowledge uploaded successfully.");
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

  return (
    <DashboardShell
      title={`Train ${agentName}`}
      description={`Configure knowledge, FAQs, and behavior rules for ${agentRole}.`}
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
              Add FAQ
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
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    void uploadPdf(file);
                  }
                }}
              />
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
                      url: urlInput.trim(),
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
                Save Text Knowledge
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
              placeholder="How should this employee perform?"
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

        {error ? <p className="mt-4 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
        {status ? <p className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{status}</p> : null}

        <button type="button" onClick={() => void saveTraining()} disabled={saving || loading} className="btn-brand mt-5 px-5 py-3 text-sm">
          {saving ? "Saving..." : "Save Training"}
        </button>
      </section>
    </DashboardShell>
  );
}




