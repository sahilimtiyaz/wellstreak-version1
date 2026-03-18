"use client";

export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";
import { supabase } from "@/lib/supabase";

type TeamMember = {
  id: string;
  email: string;
  role: "owner" | "admin" | "member";
  status: "invited" | "active" | "revoked";
  created_at: string;
};

export default function SettingsPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [companyName, setCompanyName] = useState("");
  const [industry, setIndustry] = useState("");
  const [size, setSize] = useState("");
  const [country, setCountry] = useState("");

  const [teamEmail, setTeamEmail] = useState("");
  const [teamRole, setTeamRole] = useState<"owner" | "admin" | "member">("member");
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [aiMode, setAiMode] = useState<"cost_optimized" | "speed_optimized" | "accuracy_optimized">("speed_optimized");
  const [primaryProvider, setPrimaryProvider] = useState<"openai" | "gemini" | "groq" | "anthropic">("openai");
  const [backupProvider, setBackupProvider] = useState<"openai" | "gemini" | "groq" | "anthropic">("anthropic");
  const [freeProvider, setFreeProvider] = useState<"openai" | "gemini" | "groq" | "anthropic">("groq");
  const [aiSaving, setAiSaving] = useState(false);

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

      const [companyRes, teamRes] = await Promise.all([
        fetch("/api/company/me", { headers: nextHeaders }),
        fetch("/api/settings/team", { headers: nextHeaders }),
      ]);

      if (companyRes.ok) {
        const payload = (await companyRes.json()) as {
          data: { company_name?: string; industry?: string; size?: string; country?: string };
        };
        setCompanyName(payload.data.company_name ?? "");
        setIndustry(payload.data.industry ?? "");
        setSize(payload.data.size ?? "");
        setCountry(payload.data.country ?? "");
      }

      if (teamRes.ok) {
        const payload = (await teamRes.json()) as { data: TeamMember[] };
        setTeamMembers(payload.data ?? []);
      }

      const aiModelRes = await fetch("/api/settings/ai-model", { headers: nextHeaders });
      if (aiModelRes.ok) {
        const payload = (await aiModelRes.json()) as {
          data: {
            mode: "cost_optimized" | "speed_optimized" | "accuracy_optimized";
            primaryProvider: "openai" | "gemini" | "groq" | "anthropic";
            backupProvider: "openai" | "gemini" | "groq" | "anthropic";
            freeProvider: "openai" | "gemini" | "groq" | "anthropic";
          };
        };
        setAiMode(payload.data.mode);
        setPrimaryProvider(payload.data.primaryProvider);
        setBackupProvider(payload.data.backupProvider);
        setFreeProvider(payload.data.freeProvider);
      }
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const updateCompany = async () => {
    if (!headers) {
      return;
    }
    setStatus(null);
    setError(null);

    const response = await fetch("/api/company/update", {
      method: "PUT",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        companyName,
        industry,
        size,
        country,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
      return;
    }
    setStatus("Company updates applied.");
  };

  const inviteTeamMember = async () => {
    if (!headers || !teamEmail.trim()) {
      return;
    }

    const response = await fetch("/api/settings/team", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: teamEmail.trim(),
        role: teamRole,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
      return;
    }
    const listRes = await fetch("/api/settings/team", { headers });
    if (listRes.ok) {
      const payload = (await listRes.json()) as { data: TeamMember[] };
      setTeamMembers(payload.data ?? []);
    }
    setStatus("Team access updated.");
    setTeamEmail("");
  };

  const updateSecurity = async () => {
    if (!headers) {
      return;
    }
    const response = await fetch("/api/settings/security", {
      method: "PUT",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mfaEnabled,
      }),
    });

    if (!response.ok) {
      setError("Something didn't go as expected. Please try again.");
      return;
    }
    setStatus("Security updates applied.");
  };

  const changePassword = async () => {
    const password = prompt("Enter new password (minimum 8 characters):");
    if (!password || password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    const { error: passwordError } = await supabase.auth.updateUser({ password });
    if (passwordError) {
      setError(passwordError.message);
      return;
    }
    setStatus("Password updated successfully.");
  };

  const exportData = async () => {
    if (!headers) {
      return;
    }
    const response = await fetch("/api/settings/export", { headers });
    if (!response.ok) {
      setError("Something didn't go as expected. Please try again.");
      return;
    }
    const payload = (await response.json()) as { data: Record<string, unknown> };
    const blob = new Blob([JSON.stringify(payload.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "wellstreak-workspace-export.json";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setStatus("Workspace export downloaded.");
  };

  const disableWorkspace = async () => {
    if (!headers) {
      return;
    }
    const response = await fetch("/api/settings/delete", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        confirmText: deleteConfirm,
      }),
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
      return;
    }
    setStatus("Workspace access disabled.");
  };

  const saveAiModelPreferences = async () => {
    if (!headers) {
      return;
    }
    setAiSaving(true);
    setError(null);
    setStatus(null);

    const response = await fetch("/api/settings/ai-model", {
      method: "PUT",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode: aiMode,
        primaryProvider,
        backupProvider,
        freeProvider,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
      setAiSaving(false);
      return;
    }

    setStatus("AI routing preferences applied.");
    setAiSaving(false);
  };

  return (
    <DashboardShell title="Settings" description="Manage company profile, team access, AI operations controls, and workspace security.">
      <section className="grid gap-4 lg:grid-cols-2">
        <article className="glass-card p-4 sm:p-6">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Company Profile</h2>
          <p className="mt-2 text-sm text-white/70">Built for real business workflows. Keep your workspace identity accurate so AI stays aligned with your business context.</p>
          <div className="mt-3 space-y-2">
            <input className="input" value={companyName} onChange={(event) => setCompanyName(event.target.value)} placeholder="Company name" />
            <input className="input" value={industry} onChange={(event) => setIndustry(event.target.value)} placeholder="Industry" />
            <input className="input" value={size} onChange={(event) => setSize(event.target.value)} placeholder="Company size" />
            <input className="input" value={country} onChange={(event) => setCountry(event.target.value)} placeholder="Country" />
            <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => void updateCompany()}>
              Apply Changes
            </button>
          </div>
        </article>

        <article className="glass-card p-4 sm:p-6">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Team Management</h2>
          <p className="mt-2 text-sm text-white/70">Your data is secure and workspace-isolated. Add the right people to your AI operations system.</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input className="input sm:flex-1" value={teamEmail} onChange={(event) => setTeamEmail(event.target.value)} placeholder="member@company.com" />
            <select className="input sm:w-40" value={teamRole} onChange={(event) => setTeamRole(event.target.value as "owner" | "admin" | "member")}>
              <option value="member">Member</option>
              <option value="admin">Admin</option>
              <option value="owner">Owner</option>
            </select>
          </div>
          <button type="button" className="btn-brand mt-2 px-4 py-2 text-sm" onClick={() => void inviteTeamMember()}>
            Add & Activate Member
          </button>
          <div className="mt-3 space-y-2">
            {teamMembers.length === 0 ? <p className="text-sm muted">Your AI workforce is ready. Add your first team member to activate collaboration.</p> : null}
            {teamMembers.map((member) => (
              <div key={member.id} className="glass-card-soft rounded-xl px-3 py-2 text-sm">
                <p className="font-semibold">{member.email}</p>
                <p className="text-xs muted">{member.role.toUpperCase()} | {member.status}</p>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <article className="glass-card p-4 sm:p-6">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">AI Operations Preferences</h2>
          <p className="mt-2 text-sm text-white/70">Choose how your AI operations system balances speed, cost, and business intelligence.</p>
          <div className="mt-3 space-y-3">
            <div>
              <label className="mb-1 block text-xs muted">Optimization Strategy</label>
              <select className="input" value={aiMode} onChange={(event) => setAiMode(event.target.value as typeof aiMode)}>
                <option value="speed_optimized">Speed Optimized</option>
                <option value="cost_optimized">Cost Optimized</option>
                <option value="accuracy_optimized">Accuracy Optimized</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs muted">Primary Provider</label>
              <select className="input" value={primaryProvider} onChange={(event) => setPrimaryProvider(event.target.value as typeof primaryProvider)}>
                <option value="openai">OpenAI</option>
                <option value="gemini">Gemini</option>
                <option value="groq">Groq</option>
                <option value="anthropic">Anthropic</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs muted">Backup Provider</label>
              <select className="input" value={backupProvider} onChange={(event) => setBackupProvider(event.target.value as typeof backupProvider)}>
                <option value="anthropic">Anthropic</option>
                <option value="openai">OpenAI</option>
                <option value="gemini">Gemini</option>
                <option value="groq">Groq</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs muted">Free Model Provider</label>
              <select className="input" value={freeProvider} onChange={(event) => setFreeProvider(event.target.value as typeof freeProvider)}>
                <option value="groq">Groq</option>
                <option value="gemini">Gemini</option>
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
              </select>
            </div>
            <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => void saveAiModelPreferences()} disabled={aiSaving}>
              {aiSaving ? "Setting things up..." : "Apply Changes"}
            </button>
          </div>
        </article>

        <article className="glass-card p-4 sm:p-6">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Security</h2>
          <p className="mt-2 text-sm text-white/70">Your data is secure and workspace-isolated.</p>
          <div className="mt-3 space-y-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={mfaEnabled} onChange={(event) => setMfaEnabled(event.target.checked)} />
              Enable 2FA for this user
            </label>
            <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => void updateSecurity()}>
              Apply Changes
            </button>
            <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => void changePassword()}>
              Change Password
            </button>
          </div>
        </article>

        <article className="glass-card p-4 sm:p-6">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Data & Account</h2>
          <p className="mt-2 text-sm text-white/70">Export business intelligence, manage workspace access, and keep operations under control.</p>
          <div className="mt-3 space-y-3">
            <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => void exportData()}>
              Export Workspace Data
            </button>
            <input className="input" value={deleteConfirm} onChange={(event) => setDeleteConfirm(event.target.value)} placeholder='Type "DELETE" to disable workspace' />
            <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => void disableWorkspace()}>
              Disable Workspace
            </button>
          </div>
        </article>
      </section>

      {status ? <p className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{status}</p> : null}
      {error ? <p className="mt-2 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}
    </DashboardShell>
  );
}


