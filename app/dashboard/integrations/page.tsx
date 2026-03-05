"use client";

export const dynamic = "force-dynamic";

import { Copy, ExternalLink } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  FacebookIcon,
  InstagramIcon,
  TelegramIcon,
  WebchatIcon,
  WhatsappIcon,
} from "@/app/components/brand-icons";
import { DashboardShell } from "@/app/components/dashboard-shell";
import { buildClientScopeHeaders, loadClientCompanyContext } from "@/lib/client-context";

type IntegrationRow = {
  id: string;
  platform: string;
  is_active: boolean;
};

type PlatformFeatureFlags = {
  integrationTempMode?: boolean;
};

type EmbeddedSignupResponse = {
  authResponse?: {
    code?: string;
  };
  status?: string;
  code?: string;
};

type FacebookSdk = {
  login: (
    callback: (response: EmbeddedSignupResponse) => void,
    options: Record<string, unknown>,
  ) => void;
};

type MetaExchangeResponse = {
  success: boolean;
  businessId: string | null;
  wabaId: string | null;
  facebookPageId: string | null;
  instagramBusinessId: string | null;
  integrationsActivated: string[];
};

export default function IntegrationsPage() {
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [companyId, setCompanyId] = useState("");
  const [userId, setUserId] = useState("");
  const [integrations, setIntegrations] = useState<IntegrationRow[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [isTrialPlan, setIsTrialPlan] = useState(false);

  const [waToken, setWaToken] = useState("");
  const [waPhoneId, setWaPhoneId] = useState("");
  const [telegramToken, setTelegramToken] = useState("");
  const [widgetOriginInput, setWidgetOriginInput] = useState("");
  const [widgetToken, setWidgetToken] = useState("");
  const [widgetTokenExpiresAt, setWidgetTokenExpiresAt] = useState<string | null>(null);
  const [widgetIssuing, setWidgetIssuing] = useState(false);
  const [integrationTempMode, setIntegrationTempMode] = useState(false);
  const [showConnectionDelayModal, setShowConnectionDelayModal] = useState(false);
  const [metaConnecting, setMetaConnecting] = useState(false);

  const metaHelpUrl =
    "https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20need%20help%20with%20Meta%20Integration.";
  const metaConfigId = process.env.NEXT_PUBLIC_META_CONFIG_ID ?? "";

  const widgetSnippet = useMemo(() => {
    const host = typeof window !== "undefined" ? window.location.origin : "https://wellstreakai.com";
    const origin = widgetOriginInput.trim() || "https://your-domain.com";
    const company = companyId || "COMPANY_ID";
    const token = widgetToken || "WIDGET_TOKEN";
    return `<script src="${host}/widget.js" data-company="${company}" data-origin="${origin}" data-token="${token}"><\/script>`;
  }, [companyId, widgetOriginInput, widgetToken]);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const context = await loadClientCompanyContext();
      if (!active || !context?.companyId) {
        return;
      }
      setCompanyId(context.companyId);
      setUserId(context.userId);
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

  useEffect(() => {
    let active = true;
    const loadFlags = async () => {
      const response = await fetch("/api/platform/feature-flags", { cache: "no-store" });
      if (!response.ok) {
        return;
      }

      const payload = (await response.json().catch(() => null)) as { data?: PlatformFeatureFlags } | null;
      if (!active) {
        return;
      }
      setIntegrationTempMode(Boolean(payload?.data?.integrationTempMode));
    };

    void loadFlags();
    return () => {
      active = false;
    };
  }, []);

  const loadIntegrations = async (nextHeaders: Record<string, string>) => {
    const response = await fetch("/api/integrations/list", { headers: nextHeaders });
    if (!response.ok) {
      return;
    }
    const payload = (await response.json()) as { data: IntegrationRow[] };
    setIntegrations(payload.data ?? []);
  };

  useEffect(() => {
    if (!headers) {
      return;
    }
    void loadIntegrations(headers);

    const loadCountdown = async () => {
      const response = await fetch("/api/subscriptions/countdown", { headers });
      if (!response.ok) {
        return;
      }
      const payload = (await response.json().catch(() => null)) as
        | { data?: { mode?: string } }
        | null;
      setIsTrialPlan(payload?.data?.mode === "trial");
    };
    void loadCountdown();
  }, [headers]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (!widgetOriginInput) {
      setWidgetOriginInput(window.location.origin);
    }
  }, [widgetOriginInput]);

  const connectOAuth = async (platform: "facebook" | "instagram") => {
    if (integrationTempMode) {
      setShowConnectionDelayModal(true);
      setError(null);
      setStatus(null);
      return;
    }

    if (!companyId || !userId || !headers) {
      setError("Workspace not ready.");
      return;
    }

    setWorking(true);
    setError(null);
    setStatus(null);

    const response = await fetch("/api/integrations/oauth/start", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ platform }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? `Failed to connect ${platform}.`);
      setWorking(false);
      return;
    }

    const payload = (await response.json().catch(() => null)) as { data?: { redirectUrl?: string } } | null;
    const redirectUrl = payload?.data?.redirectUrl;
    if (!redirectUrl) {
      setError("Failed to start OAuth flow.");
      setWorking(false);
      return;
    }

    window.location.href = redirectUrl;
  };

  const testWhatsApp = async () => {
    if (integrationTempMode) {
      setShowConnectionDelayModal(true);
      setError(null);
      setStatus(null);
      return;
    }

    if (!headers) {
      return;
    }
    setWorking(true);
    setError(null);
    setStatus(null);

    const response = await fetch("/api/integrations/test", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        platform: "whatsapp",
        token: waToken,
        phoneNumberId: waPhoneId,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "WhatsApp connection test failed.");
      setWorking(false);
      return;
    }

    setStatus("WhatsApp integration connected and verified.");
    await loadIntegrations(headers);
    setWorking(false);
  };

  const testTelegram = async () => {
    if (!headers) {
      return;
    }
    setWorking(true);
    setError(null);
    setStatus(null);

    const response = await fetch("/api/integrations/test", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        platform: "telegram",
        token: telegramToken,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Telegram connection test failed.");
      setWorking(false);
      return;
    }

    setStatus("Telegram integration connected and verified.");
    await loadIntegrations(headers);
    setWorking(false);
  };

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(widgetSnippet);
      setStatus("Widget snippet copied.");
      setError(null);
    } catch {
      setError("Failed to copy widget snippet.");
    }
  };

  const issueWidgetToken = async () => {
    if (!headers || !companyId) {
      setError("Workspace not ready.");
      return;
    }

    const origin = widgetOriginInput.trim();
    if (!origin) {
      setError("Enter website origin (example: https://example.com).");
      return;
    }

    setWidgetIssuing(true);
    setError(null);
    setStatus(null);

    const response = await fetch("/api/widget/token", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ origin }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string; details?: string } };
      setError(payload.error?.message ?? "Failed to generate widget token.");
      setWidgetIssuing(false);
      return;
    }

    const payload = (await response.json().catch(() => null)) as
      | {
          data?: {
            token?: string;
            origin?: string;
            expiresAt?: string;
          };
        }
      | null;
    const token = payload?.data?.token ?? "";
    if (!token) {
      setError("Widget token generation returned empty token.");
      setWidgetIssuing(false);
      return;
    }

    setWidgetToken(token);
    setWidgetOriginInput(payload?.data?.origin ?? origin);
    setWidgetTokenExpiresAt(payload?.data?.expiresAt ?? null);
    setStatus("Website widget token generated. Copy the updated script snippet.");
    setWidgetIssuing(false);
  };

  const connectedPlatforms = new Set(integrations.filter((item) => item.is_active).map((item) => item.platform));

  const sendCodeToBackend = async (code: string) => {
    if (!headers) {
      setError("Workspace headers missing. Please refresh.");
      return;
    }
    setMetaConnecting(true);
    setError(null);
    setStatus(null);

    const response = await fetch("/api/meta/exchange-code", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string; details?: string } };
      setError(payload.error?.message ?? "Meta code exchange failed.");
      setMetaConnecting(false);
      return;
    }

    const payload = (await response.json().catch(() => null)) as { data?: MetaExchangeResponse } | null;
    const activated = payload?.data?.integrationsActivated ?? [];
    setStatus(
      activated.length > 0
        ? `Meta embedded signup complete. Activated: ${activated.join(", ")}.`
        : "Meta embedded signup complete.",
    );
    await loadIntegrations(headers);
    setMetaConnecting(false);
  };

  const launchEmbeddedSignup = () => {
    if (integrationTempMode) {
      setShowConnectionDelayModal(true);
      setError(null);
      setStatus(null);
      return;
    }

    if (!metaConfigId) {
      setError("Missing NEXT_PUBLIC_META_CONFIG_ID.");
      return;
    }

    const fb = (window as Window & { FB?: FacebookSdk }).FB;
    if (!fb) {
      setError("Meta SDK not loaded yet. Please refresh and try again.");
      return;
    }

    setMetaConnecting(true);
    setError(null);
    setStatus(null);

    fb.login(
      (response: EmbeddedSignupResponse) => {
        const code = response?.authResponse?.code ?? response?.code ?? "";
        if (!code) {
          setMetaConnecting(false);
          setError("Embedded signup cancelled or authorization code missing.");
          return;
        }
        void sendCodeToBackend(code);
      },
      {
        config_id: metaConfigId,
        response_type: "code",
        override_default_response_type: true,
        scope: [
          "whatsapp_business_management",
          "whatsapp_business_messaging",
          "pages_messaging",
          "instagram_manage_messages",
          "pages_show_list",
          "pages_read_engagement",
          "pages_manage_metadata",
          "business_management",
          "instagram_basic",
        ].join(","),
      },
    );
  };

  return (
    <DashboardShell
      title="Integrations"
      description="Connect communication channels once and route conversations to the right AI employee in real time."
    >
      {isTrialPlan ? (
        <p className="mb-4 rounded-lg border border-amber-300/35 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
          Trial limit active: up to 2 connected integrations. Upgrade to unlock unlimited channel activation.
        </p>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="glass-card p-4 sm:p-6 xl:col-span-2">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Meta Embedded Signup</h2>
          <p className="mt-2 text-sm muted">
            Connect WhatsApp Business, Instagram Business, and Facebook Page in one guided Meta flow.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-brand px-4 py-2 text-sm"
              onClick={launchEmbeddedSignup}
              disabled={metaConnecting || working}
            >
              {metaConnecting ? "Connecting..." : "Connect Meta Business"}
            </button>
            {!metaConfigId ? (
              <span className="text-xs text-amber-300">Set NEXT_PUBLIC_META_CONFIG_ID in environment.</span>
            ) : null}
          </div>
        </article>

        <article className="glass-card p-4 sm:p-6">
          <h2 className="inline-flex items-center gap-2 font-[var(--font-space-grotesk)] text-xl font-bold">
            <FacebookIcon className="h-5 w-5" />
            Facebook
          </h2>
          <p className="mt-2 text-sm muted">OAuth login, page token setup, and webhook-ready connection.</p>
          <div className="mt-3 flex items-center gap-2">
            <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => void connectOAuth("facebook")}>
              Connect Facebook
            </button>
            <span className={`text-xs ${connectedPlatforms.has("facebook") ? "text-emerald-300" : "text-white/60"}`}>
              {connectedPlatforms.has("facebook") ? "Connected" : "Not connected"}
            </span>
          </div>
        </article>

        <article className="glass-card p-4 sm:p-6">
          <h2 className="inline-flex items-center gap-2 font-[var(--font-space-grotesk)] text-xl font-bold">
            <InstagramIcon className="h-5 w-5" />
            Instagram
          </h2>
          <p className="mt-2 text-sm muted">Instagram Graph API OAuth and business account link flow.</p>
          <div className="mt-3 flex items-center gap-2">
            <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => void connectOAuth("instagram")}>
              Connect Instagram
            </button>
            <span className={`text-xs ${connectedPlatforms.has("instagram") ? "text-emerald-300" : "text-white/60"}`}>
              {connectedPlatforms.has("instagram") ? "Connected" : "Not connected"}
            </span>
          </div>
        </article>
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-2">
        <article className="glass-card p-4 sm:p-6">
          <h2 className="inline-flex items-center gap-2 font-[var(--font-space-grotesk)] text-xl font-bold">
            <WhatsappIcon className="h-5 w-5" />
            WhatsApp Cloud API
          </h2>
          <div className="mt-3 space-y-2">
            <input className="input" value={waToken} onChange={(event) => setWaToken(event.target.value)} placeholder="Cloud API token" />
            <input className="input" value={waPhoneId} onChange={(event) => setWaPhoneId(event.target.value)} placeholder="Phone number ID" />
            <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => void testWhatsApp()} disabled={working}>
              {working ? "Testing..." : "Test Connection"}
            </button>
            <p className={`text-xs ${connectedPlatforms.has("whatsapp") ? "text-emerald-300" : "text-white/60"}`}>
              {connectedPlatforms.has("whatsapp") ? "Connected" : "Not connected"}
            </p>
          </div>
        </article>

        <article className="glass-card p-4 sm:p-6">
          <h2 className="inline-flex items-center gap-2 font-[var(--font-space-grotesk)] text-xl font-bold">
            <TelegramIcon className="h-5 w-5" />
            Telegram Bot API
          </h2>
          <div className="mt-3 space-y-2">
            <input
              className="input"
              value={telegramToken}
              onChange={(event) => setTelegramToken(event.target.value)}
              placeholder="Telegram bot token"
            />
            <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => void testTelegram()} disabled={working}>
              {working ? "Testing..." : "Test Connection"}
            </button>
            <p className={`text-xs ${connectedPlatforms.has("telegram") ? "text-emerald-300" : "text-white/60"}`}>
              {connectedPlatforms.has("telegram") ? "Connected" : "Not connected"}
            </p>
          </div>
        </article>
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-2">
        <article className="glass-card p-4 sm:p-6">
          <h2 className="inline-flex items-center gap-2 font-[var(--font-space-grotesk)] text-xl font-bold">
            <WebchatIcon className="h-5 w-5" />
            Website Widget
          </h2>
          <p className="mt-2 text-sm muted">Embed this script on your website to activate live chat routing.</p>
          <div className="mt-3 space-y-2">
            <input
              className="input"
              value={widgetOriginInput}
              onChange={(event) => {
                setWidgetOriginInput(event.target.value);
                setWidgetToken("");
                setWidgetTokenExpiresAt(null);
              }}
              placeholder="Website origin (example: https://example.com)"
            />
            <button
              type="button"
              className="btn-brand px-4 py-2 text-sm"
              onClick={() => void issueWidgetToken()}
              disabled={widgetIssuing}
            >
              {widgetIssuing ? "Generating token..." : "Generate Widget Token"}
            </button>
            {widgetTokenExpiresAt ? (
              <p className="text-xs text-emerald-300">Token valid until: {new Date(widgetTokenExpiresAt).toLocaleString()}</p>
            ) : (
              <p className="text-xs text-white/60">Generate token after setting your website origin.</p>
            )}
          </div>
          <pre className="mt-3 overflow-x-auto rounded-xl border border-white/15 bg-[#090f1c] p-3 text-xs text-cyan-100">{widgetSnippet}</pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn-ghost inline-flex items-center gap-2 px-3 py-2 text-sm" onClick={() => void copySnippet()}>
              <Copy size={14} /> Copy Script
            </button>
            <a href="/chat" className="btn-ghost inline-flex items-center gap-2 px-3 py-2 text-sm">
              <ExternalLink size={14} /> Test in Chat Console
            </a>
          </div>
        </article>
      </section>

      <section className="mt-4 glass-card p-4 sm:p-6">
        <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Live Integration Status</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {["facebook", "instagram", "whatsapp", "webchat", "telegram"].map((platform) => (
            <div key={platform} className="glass-card-soft rounded-xl px-3 py-2 text-sm">
              <p className="inline-flex items-center gap-2 uppercase text-white/80">
                {platform === "facebook" ? <FacebookIcon className="h-4 w-4" /> : null}
                {platform === "instagram" ? <InstagramIcon className="h-4 w-4" /> : null}
                {platform === "whatsapp" ? <WhatsappIcon className="h-4 w-4" /> : null}
                {platform === "webchat" ? <WebchatIcon className="h-4 w-4" /> : null}
                {platform === "telegram" ? <TelegramIcon className="h-4 w-4" /> : null}
                {platform}
              </p>
              <p className={`mt-1 text-xs ${connectedPlatforms.has(platform) ? "text-emerald-300" : "text-red-300"}`}>
                {connectedPlatforms.has(platform) ? "Connected" : "Disconnected"}
              </p>
            </div>
          ))}
        </div>
      </section>

      {status ? <p className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{status}</p> : null}
      {error ? <p className="mt-2 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}

      {showConnectionDelayModal ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#020814]/80 px-4">
          <article className="w-full max-w-lg rounded-2xl border border-white/20 bg-[#0d1a34]/95 p-5 shadow-[0_20px_80px_rgba(4,11,24,0.65)] sm:p-6">
            <h3 className="font-[var(--font-space-grotesk)] text-2xl font-bold text-white">Connection Delay Notice</h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">
              Many businesses are integrating right now.
              <br />
              Meta connection servers are experiencing temporary delays.
              <br />
              Our team can assist you with priority integration.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <a href={metaHelpUrl} target="_blank" rel="noreferrer" className="btn-brand px-4 py-2 text-sm">
                Speak With Our Team
              </a>
              <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => setShowConnectionDelayModal(false)}>
                Try Again Later
              </button>
            </div>
          </article>
        </div>
      ) : null}
    </DashboardShell>
  );
}


