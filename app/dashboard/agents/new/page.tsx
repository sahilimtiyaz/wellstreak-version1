"use client";

export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { HIRE_ROLE_OPTIONS, type AgentRoleKey } from "@/lib/agents";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";
import { TRIAL_MAX_AI_EMPLOYEES, TRIAL_MAX_CHANNELS_PER_EMPLOYEE } from "@/lib/constants";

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
  const [isTrialPlan, setIsTrialPlan] = useState(false);
  const [agentCount, setAgentCount] = useState(0);
  const [contextLoading, setContextLoading] = useState(true);

  const role = HIRE_ROLE_OPTIONS.find((item) => item.key === roleKey) ?? HIRE_ROLE_OPTIONS[0];
  const roleLabel = roleKey === "custom" ? customRoleName.trim() || "Custom AI Employee" : role.label;
  const paidChannels = Math.max(selectedChannels.length - includedChannels, 0);

  const monthlyPrice = useMemo(() => {
    const channelCost = paidChannels * channelFee;
    return role.basePrice + channelCost;
  }, [paidChannels, role.basePrice]);

  const trialEmployeeLimitReached = isTrialPlan && agentCount >= TRIAL_MAX_AI_EMPLOYEES;

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const context = await loadClientCompanyContext();
      if (!active || !context?.companyId) {
        setContextLoading(false);
        return;
      }

      const headers = buildClientScopeHeaders(context);
      if (!headers) {
        setContextLoading(false);
        return;
      }

      const [countdownResponse, agentsResponse] = await Promise.all([
        fetch("/api/subscriptions/countdown", { headers }),
        fetch("/api/agents/list", { headers }),
      ]);

      if (!active) {
        return;
      }

      if (countdownResponse.ok) {
        const countdownPayload = (await countdownResponse.json().catch(() => null)) as
          | { data?: { mode?: string } }
          | null;
        setIsTrialPlan(countdownPayload?.data?.mode === "trial");
      }

      if (agentsResponse.ok) {
        const agentsPayload = (await agentsResponse.json().catch(() => null)) as
          | { data?: Array<{ id: string }> }
          | null;
        setAgentCount(Array.isArray(agentsPayload?.data) ? agentsPayload.data.length : 0);
      }

      setContextLoading(false);
    };

    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const toggleChannel = (key: string) => {
    setSelectedChannels((prev) => {
      if (prev.includes(key)) {
        return prev.filter((item) => item !== key);
      }
      if (isTrialPlan && prev.length >= TRIAL_MAX_CHANNELS_PER_EMPLOYEE) {
        setError(`Trial plan supports up to ${TRIAL_MAX_CHANNELS_PER_EMPLOYEE} channels per employee.`);
        return prev;
      }
      return [...prev, key];
    });
  };

  const handleHire = async () => {
    setLoading(true);
    setError(null);

    if (trialEmployeeLimitReached) {
      setError(`Trial plan allows only ${TRIAL_MAX_AI_EMPLOYEES} AI employee. Upgrade to hire more.`);
      setLoading(false);
      return;
    }

    if (isTrialPlan && selectedChannels.length > TRIAL_MAX_CHANNELS_PER_EMPLOYEE) {
      setError(`Trial plan supports up to ${TRIAL_MAX_CHANNELS_PER_EMPLOYEE} channels per employee.`);
      setLoading(false);
      return;
    }

    const context = await loadClientCompanyContext();
    if (!context?.companyId) {
      setError("Workspace not found. Complete signup first.");
      setLoading(false);
      return;
    }

    const response = await fetch("/api/agents/create", {
      method: "POST",
      headers: {
        ...buildClientScopeHeaders(context),
        "Content-Type": "application/json",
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
    setAgentCount((prev) => prev + 1);
    const params = new URLSearchParams({
      id: payload.data.id,
      name: payload.data.displayName,
    });
    router.push(`/dashboard/agents/new/success?${params.toString()}`);
  };

  return (
    <DashboardShell
      title="Hire AI Employee"
      description="Create your first AI staff member to start handling conversations."
    >
      <section className="grid gap-4 xl:grid-cols-3">
        <article className="glass-card p-4 sm:p-6 xl:col-span-2">
          <h2 className="font-[var(--font-space-grotesk)] text-2xl font-bold">Employee Configuration</h2>
          <p className="mt-2 text-sm muted">Built for real business workflows. Launch the right employee and activate your AI operations system instantly.</p>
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
                const isDisabled =
                  !selected &&
                  isTrialPlan &&
                  selectedChannels.length >= TRIAL_MAX_CHANNELS_PER_EMPLOYEE;
                return (
                  <button
                    key={channel.key}
                    type="button"
                    onClick={() => toggleChannel(channel.key)}
                    disabled={isDisabled}
                    className={`rounded-xl border px-3 py-2 text-left text-sm transition ${
                      selected
                        ? "border-cyan-300/55 bg-cyan-500/15 text-white"
                        : isDisabled
                          ? "cursor-not-allowed border-white/10 bg-white/5 text-white/35"
                          : "border-white/15 bg-white/5 text-white/75 hover:border-white/30 hover:text-white"
                    }`}
                  >
                    {channel.label}
                  </button>
                );
              })}
            </div>
            {isTrialPlan ? (
              <p className="mt-2 text-xs muted">
                Trial limit: max {TRIAL_MAX_CHANNELS_PER_EMPLOYEE} channels per employee.
              </p>
            ) : null}
          </div>

          {error ? <p className="mt-4 rounded-lg border border-red-400/35 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}

          <button
            type="button"
            onClick={() => void handleHire()}
            disabled={loading || contextLoading || trialEmployeeLimitReached}
            className="btn-brand mt-5 px-5 py-3 text-sm"
          >
            {loading ? "Setting things up..." : trialEmployeeLimitReached ? "Trial Limit Reached" : "Add & Activate Employee"}
          </button>
          {trialEmployeeLimitReached ? (
            <p className="mt-2 text-xs text-amber-300">
              Trial workspace allows one employee only. Upgrade plan to hire additional AI staff.
            </p>
          ) : null}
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
          {isTrialPlan ? (
            <p className="mt-1 text-xs text-amber-300">
              Trial mode active: one employee maximum and up to {TRIAL_MAX_CHANNELS_PER_EMPLOYEE} channels.
            </p>
          ) : null}
        </article>
      </section>
    </DashboardShell>
  );
}



