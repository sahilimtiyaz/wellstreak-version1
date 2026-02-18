"use client";

export const dynamic = "force-dynamic";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { HIRE_ROLE_OPTIONS, type AgentRoleKey } from "@/lib/agents";
import { loadClientCompanyContext } from "@/lib/client-context";

const channels = [
  { key: "whatsapp", label: "WhatsApp" },
  { key: "instagram", label: "Instagram" },
  { key: "facebook", label: "Facebook" },
  { key: "webchat", label: "Website" },
  { key: "telegram", label: "Telegram" },
];

const channelFee = 499;
const includedChannels = 2;

export default function NewAgentPage() {
  const router = useRouter();
  const [roleKey, setRoleKey] = useState<AgentRoleKey>("sales");
  const [customRoleName, setCustomRoleName] = useState("");
  const [displayName, setDisplayName] = useState("Alex");
  const [tone, setTone] = useState("professional");
  const [selectedChannels, setSelectedChannels] = useState<string[]>(["webchat"]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const role = HIRE_ROLE_OPTIONS.find((item) => item.key === roleKey) ?? HIRE_ROLE_OPTIONS[0];
  const roleLabel = roleKey === "custom" ? customRoleName.trim() || "Custom AI Employee" : role.label;
  const paidChannels = Math.max(selectedChannels.length - includedChannels, 0);

  const monthlyPrice = useMemo(() => {
    const channelCost = paidChannels * channelFee;
    return role.basePrice + channelCost;
  }, [paidChannels, role.basePrice]);

  const toggleChannel = (key: string) => {
    setSelectedChannels((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]));
  };

  const handleHire = async () => {
    setLoading(true);
    setError(null);

    const context = await loadClientCompanyContext();
    if (!context?.companyId) {
      setError("Workspace not found. Complete signup first.");
      setLoading(false);
      return;
    }

    const response = await fetch("/api/agents/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-company-id": context.companyId,
        "x-user-id": context.userId,
      },
      body: JSON.stringify({
        roleKey,
        roleLabel,
        displayName: displayName.trim() || "AI Employee",
        tone,
        channels: selectedChannels,
        monthlyPrice,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Failed to hire employee.");
      setLoading(false);
      return;
    }

    const payload = (await response.json()) as { data: { id: string; displayName: string } };
    const params = new URLSearchParams({
      id: payload.data.id,
      name: payload.data.displayName,
    });
    router.push(`/dashboard/agents/new/success?${params.toString()}`);
  };

  return (
    <DashboardShell
      title="Hire AI Employee"
      description="Select role, name, channels, and pricing impact. Deployment is instant once hired."
    >
      <section className="grid gap-4 xl:grid-cols-3">
        <article className="glass-card p-4 sm:p-6 xl:col-span-2">
          <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Employee Configuration</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs muted">Role</label>
              <select className="input" value={roleKey} onChange={(event) => setRoleKey(event.target.value as AgentRoleKey)}>
                <option value="sales">Sales Executive</option>
                <option value="support">Support Agent</option>
                <option value="hr">HR Recruiter</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs muted">Assign Name</label>
              <input className="input" value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Alex" />
            </div>
          </div>

          {roleKey === "custom" ? (
            <div className="mt-4">
              <label className="mb-1 block text-xs muted">Custom Role Label</label>
              <input
                className="input"
                value={customRoleName}
                onChange={(event) => setCustomRoleName(event.target.value)}
                placeholder="Operations Closer"
              />
            </div>
          ) : null}

          <div className="mt-4">
            <label className="mb-1 block text-xs muted">Tone</label>
            <select className="input" value={tone} onChange={(event) => setTone(event.target.value)}>
              <option value="professional">Professional</option>
              <option value="friendly">Friendly</option>
              <option value="assertive">Assertive</option>
              <option value="consultative">Consultative</option>
            </select>
          </div>

          <div className="mt-5">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">SELECT CHANNELS</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {channels.map((channel) => {
                const selected = selectedChannels.includes(channel.key);
                return (
                  <button
                    key={channel.key}
                    type="button"
                    onClick={() => toggleChannel(channel.key)}
                    className={`rounded-xl border px-3 py-2 text-left text-sm transition ${
                      selected
                        ? "border-cyan-300/55 bg-cyan-500/15 text-white"
                        : "border-white/15 bg-white/5 text-white/75 hover:border-white/30 hover:text-white"
                    }`}
                  >
                    {channel.label}
                  </button>
                );
              })}
            </div>
          </div>

          {error ? <p className="mt-4 rounded-lg border border-red-400/35 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}

          <button type="button" onClick={() => void handleHire()} disabled={loading} className="btn-brand mt-5 px-5 py-3 text-sm">
            {loading ? "Hiring..." : "Hire Employee"}
          </button>
        </article>

        <article className="glass-card p-4 sm:p-6">
          <h3 className="font-[var(--font-space-grotesk)] text-xl font-bold">Pricing Impact</h3>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="muted">{roleLabel}</span>
              <span>INR {role.basePrice}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="muted">
                Channels ({selectedChannels.length} selected, first {includedChannels} included)
              </span>
              <span>INR {paidChannels * channelFee}</span>
            </div>
            <div className="border-t border-white/10 pt-2">
              <div className="flex items-center justify-between text-base font-semibold">
                <span>Total Monthly</span>
                <span>INR {monthlyPrice}</span>
              </div>
            </div>
          </div>
          <p className="mt-4 text-xs muted">Includes default prompt assignment and live channel routing setup.</p>
          <p className="mt-1 text-xs text-cyan-200/85">From 3rd integration onward, each channel adds INR {channelFee}/month.</p>
        </article>
      </section>
    </DashboardShell>
  );
}



