"use client";

export const dynamic = "force-dynamic";

import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { Copy, ExternalLink, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { TelegramIcon, WebchatIcon, WhatsappIcon, InstagramIcon, FacebookIcon } from "@/app/components/brand-icons";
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

type MetaStatusResponse = {
  connected: boolean;
  status: "pending" | "connected" | "active";
  businessId: string | null;
  wabaId: string | null;
  phoneNumberId: string | null;
  phoneNumberDisplay: string | null;
  facebookPageId: string | null;
  facebookPageName: string | null;
  instagramBusinessId: string | null;
  instagramUsername: string | null;
  lastMessageReceivedAt: string | null;
  webhookSubscribed: boolean;
};

type FacebookSdk = {
  login: (
    callback: (response: EmbeddedSignupResponse) => void,
    options: Record<string, unknown>,
  ) => void;
  init: (options: Record<string, unknown>) => void;
};

declare global {
  interface Window {
    FB?: FacebookSdk;
    fbAsyncInit?: () => void;
  }
}

export default function IntegrationsPage() {
  const searchParams = useSearchParams();
  const [headers, setHeaders] = useState<Record<string, string> | null>(null);
  const [companyId, setCompanyId] = useState("");
  const [integrations, setIntegrations] = useState<IntegrationRow[]>([]);
  const [metaStatus, setMetaStatus] = useState<MetaStatusResponse | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [telegramToken, setTelegramToken] = useState("");
  const [widgetOriginInput, setWidgetOriginInput] = useState("");
  const [widgetToken, setWidgetToken] = useState("");
  const [widgetTokenExpiresAt, setWidgetTokenExpiresAt] = useState<string | null>(null);
  const [widgetIssuing, setWidgetIssuing] = useState(false);
  const [metaConnecting, setMetaConnecting] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const [integrationTempMode, setIntegrationTempMode] = useState(false);
  const [showConnectionDelayModal, setShowConnectionDelayModal] = useState(false);

  const metaAppId = process.env.NEXT_PUBLIC_META_APP_ID ?? "";
  const metaConfigId = process.env.NEXT_PUBLIC_META_CONFIG_ID ?? "";
  const metaRedirectUri =
    process.env.NEXT_PUBLIC_META_REDIRECT_URI ??
    "https://wellstreakai.com/dashboard/integrations";
  const metaHelpUrl =
    "https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20need%20help%20with%20Meta%20Integration.";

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
    const response = await fetch("/api/integrations/list", { headers: nextHeaders, cache: "no-store" });
    if (!response.ok) {
      return;
    }
    const payload = (await response.json()) as { data: IntegrationRow[] };
    setIntegrations(payload.data ?? []);
  };

  const loadMetaStatus = async (nextHeaders: Record<string, string>) => {
    const response = await fetch("/api/meta/status", { headers: nextHeaders, cache: "no-store" });
    if (!response.ok) {
      return;
    }
    const payload = (await response.json()) as { data?: MetaStatusResponse };
    setMetaStatus(payload.data ?? null);
  };

  useEffect(() => {
    if (!headers) {
      return;
    }
    void loadIntegrations(headers);
    void loadMetaStatus(headers);
  }, [headers]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (window.FB) {
      setSdkReady(true);
      return;
    }

    const interval = window.setInterval(() => {
      if (window.FB) {
        setSdkReady(true);
        window.clearInterval(interval);
      }
    }, 300);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (!widgetOriginInput) {
      setWidgetOriginInput(window.location.origin);
    }
  }, [widgetOriginInput]);

  useEffect(() => {
    if (!headers) {
      return;
    }

    const onMessage = async (event: MessageEvent) => {
      if (!(event.origin === "https://www.facebook.com" || event.origin === "https://web.facebook.com")) {
        return;
      }

      let payload: Record<string, unknown> | null = null;
      if (typeof event.data === "string") {
        try {
          payload = JSON.parse(event.data) as Record<string, unknown>;
        } catch {
          return;
        }
      } else if (event.data && typeof event.data === "object") {
        payload = event.data as Record<string, unknown>;
      }

      if (!payload) {
        return;
      }

      const eventType = String(payload.type ?? "");
      const eventName = String(payload.event ?? "");
      if (eventType !== "WA_EMBEDDED_SIGNUP" || eventName !== "FINISH") {
        return;
      }

      const data = (payload.data ?? {}) as Record<string, unknown>;
      const businessId = typeof data.business_id === "string" ? data.business_id : "";
      const wabaId = typeof data.waba_id === "string" ? data.waba_id : "";
      const phoneNumberId = typeof data.phone_number_id === "string" ? data.phone_number_id : "";

      if (!businessId && !wabaId && !phoneNumberId) {
        return;
      }

      await fetch("/api/meta/onboard", {
        method: "POST",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          business_id: businessId || null,
          waba_id: wabaId || null,
          phone_number_id: phoneNumberId || null,
        }),
      }).catch(() => null);

      await loadMetaStatus(headers);
    };

    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
    };
  }, [headers]);

  const connectedPlatforms = new Set(
    integrations.filter((row) => row.is_active).map((row) => row.platform),
  );

  const isMobileBrowser = () => {
    if (typeof window === "undefined") {
      return false;
    }
    return /Android|iPhone|iPad|iPod|Mobile/i.test(window.navigator.userAgent);
  };

  const buildMetaRedirectUrl = () => {
    const redirect = new URL("https://www.facebook.com/v21.0/dialog/oauth");
    redirect.searchParams.set("client_id", metaAppId);
    redirect.searchParams.set("redirect_uri", metaRedirectUri);
    redirect.searchParams.set("response_type", "code");
    redirect.searchParams.set("config_id", metaConfigId);
    redirect.searchParams.set("override_default_response_type", "true");
    redirect.searchParams.set(
      "scope",
      [
        "business_management",
        "pages_show_list",
        "pages_read_engagement",
        "pages_messaging",
        "instagram_basic",
        "instagram_manage_messages",
        "whatsapp_business_management",
        "whatsapp_business_messaging",
      ].join(","),
    );
    return redirect.toString();
  };

  const sendCodeToBackend = async (code: string) => {
    if (!headers) {
      setError("Workspace headers missing. Please refresh.");
      setMetaConnecting(false);
      return;
    }

    const response = await fetch("/api/meta/oauth", {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ code }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
      setMetaConnecting(false);
      return;
    }

    setStatus("Your business channels are connected. Your AI will start handling conversations once connected.");
    await Promise.allSettled([loadIntegrations(headers), loadMetaStatus(headers)]);
    setMetaConnecting(false);

    if (typeof window !== "undefined") {
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.delete("code");
      currentUrl.searchParams.delete("state");
      currentUrl.searchParams.delete("error");
      currentUrl.searchParams.delete("error_code");
      currentUrl.searchParams.delete("error_message");
      currentUrl.searchParams.delete("error_description");
      window.history.replaceState({}, "", currentUrl.toString());
    }
  };

  useEffect(() => {
    const code = searchParams.get("code");
    const returnedError =
      searchParams.get("error_message") ??
      searchParams.get("error_description") ??
      searchParams.get("error");

    if (returnedError) {
      setError(returnedError);
      return;
    }

    if (!code || !headers || metaConnecting) {
      return;
    }

    void sendCodeToBackend(code);
  }, [headers, metaConnecting, searchParams]);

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

    const fb = window.FB;
    if (!fb || !sdkReady) {
      setError("Something didn't go as expected. Please refresh and try again.");
      return;
    }

    setMetaConnecting(true);
    setError(null);
    setStatus(null);

    fb.login(
      (response: EmbeddedSignupResponse) => {
        const code = response?.authResponse?.code ?? response?.code ?? "";
        if (!code) {
          if (isMobileBrowser()) {
            setStatus("Redirecting to Meta login...");
            window.location.assign(buildMetaRedirectUrl());
            return;
          }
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
      },
    );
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

    setStatus("Telegram is connected. Your AI will start handling conversations once connected.");
    await loadIntegrations(headers);
    setWorking(false);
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
      const payload = (await response.json().catch(() => ({}))) as { error?: { message?: string } };
      setError(payload.error?.message ?? "Something didn't go as expected. Please try again.");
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
      setError("Something didn't go as expected. Please try again.");
      setWidgetIssuing(false);
      return;
    }

    setWidgetToken(token);
    setWidgetOriginInput(payload?.data?.origin ?? origin);
    setWidgetTokenExpiresAt(payload?.data?.expiresAt ?? null);
    setStatus("Website widget token generated. Copy the updated script snippet.");
    setWidgetIssuing(false);
  };

  const copySnippet = async () => {
    try {
      await navigator.clipboard.writeText(widgetSnippet);
      setStatus("Widget script copied.");
      setError(null);
    } catch {
      setError("Something didn't go as expected. Please try again.");
    }
  };

  return (
    <DashboardShell
      title="Integrations"
      description="Connect Meta channels in one flow, then plug Telegram and website widget."
    >
      {metaAppId ? (
        <>
          <Script id="meta-sdk-init-integrations" strategy="afterInteractive">
            {`window.fbAsyncInit = function () {
  if (!window.FB) return;
  window.FB.init({
    appId: '${metaAppId}',
    cookie: true,
    xfbml: true,
    version: 'v21.0'
  });
  window.__wsMetaSdkReady = true;
};`}
          </Script>
          <Script
            id="meta-sdk-script-integrations"
            src="https://connect.facebook.net/en_US/sdk.js"
            strategy="afterInteractive"
            crossOrigin="anonymous"
            onLoad={() => {
              if (window.FB) {
                setSdkReady(true);
              }
            }}
            onError={() => {
              setError("Something didn't go as expected. Please try again.");
              setSdkReady(false);
            }}
          />
        </>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-2">
        <article className="glass-card p-4 sm:p-6 xl:col-span-2">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-bold">Meta Channels</h2>
          <p className="mt-2 text-sm muted">Connecting your business channels... your AI will start handling conversations once connected.</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn-brand px-4 py-2 text-sm"
              onClick={launchEmbeddedSignup}
              disabled={metaConnecting || !metaAppId || !metaConfigId}
            >
              {metaConnecting ? "Connecting your business channels..." : "Add & Activate Meta Business"}
            </button>
            <button
              type="button"
              className="btn-ghost inline-flex items-center gap-2 px-3 py-2 text-sm"
              onClick={() => headers && void loadMetaStatus(headers)}
            >
              <RefreshCw size={14} /> Refresh Status
            </button>
            {!metaAppId ? (
              <span className="text-xs text-amber-300">Set NEXT_PUBLIC_META_APP_ID.</span>
            ) : null}
            {!metaConfigId ? (
              <span className="text-xs text-amber-300">Set NEXT_PUBLIC_META_CONFIG_ID.</span>
            ) : null}
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            <div className="glass-card-soft rounded-xl px-3 py-2 text-sm">
              <p className="inline-flex items-center gap-2 uppercase text-white/80">
                <WhatsappIcon className="h-4 w-4" /> WhatsApp
              </p>
              <p className={`mt-1 text-xs ${connectedPlatforms.has("whatsapp") ? "text-emerald-300" : "text-red-300"}`}>
                {connectedPlatforms.has("whatsapp") ? "Connected and ready" : "Not active yet"}
              </p>
            </div>
            <div className="glass-card-soft rounded-xl px-3 py-2 text-sm">
              <p className="inline-flex items-center gap-2 uppercase text-white/80">
                <InstagramIcon className="h-4 w-4" /> Instagram
              </p>
              <p className={`mt-1 text-xs ${connectedPlatforms.has("instagram") ? "text-emerald-300" : "text-red-300"}`}>
                {connectedPlatforms.has("instagram") ? "Connected and ready" : "Not active yet"}
              </p>
            </div>
            <div className="glass-card-soft rounded-xl px-3 py-2 text-sm">
              <p className="inline-flex items-center gap-2 uppercase text-white/80">
                <FacebookIcon className="h-4 w-4" /> Messenger
              </p>
              <p className={`mt-1 text-xs ${connectedPlatforms.has("facebook") ? "text-emerald-300" : "text-red-300"}`}>
                {connectedPlatforms.has("facebook") ? "Connected and ready" : "Not active yet"}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-white/15 bg-[#090f1c] p-3 text-xs text-cyan-100">
            <p><strong>Status:</strong> {metaStatus?.status ?? "preparing connection"}</p>
            <p><strong>Business ID:</strong> {metaStatus?.businessId ?? "—"}</p>
            <p><strong>WABA ID:</strong> {metaStatus?.wabaId ?? "—"}</p>
            <p><strong>Phone Number ID:</strong> {metaStatus?.phoneNumberId ?? "—"}</p>
            <p><strong>Phone Number:</strong> {metaStatus?.phoneNumberDisplay ?? "—"}</p>
            <p><strong>Page Name:</strong> {metaStatus?.facebookPageName ?? "—"}</p>
            <p><strong>Instagram Account:</strong> {metaStatus?.instagramUsername ?? "—"}</p>
            <p><strong>Receiving Messages:</strong> {metaStatus?.lastMessageReceivedAt ? "Yes" : "No"}</p>
          </div>
        </article>
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-2">
        <article className="glass-card p-4 sm:p-6">
          <h2 className="inline-flex items-center gap-2 font-[var(--font-space-grotesk)] text-xl font-bold">
            <TelegramIcon className="h-5 w-5" />
            Telegram
          </h2>
          <div className="mt-3 space-y-2">
            <input
              className="input"
              value={telegramToken}
              onChange={(event) => setTelegramToken(event.target.value)}
              placeholder="Telegram bot token"
            />
            <button type="button" className="btn-brand px-4 py-2 text-sm" onClick={() => void testTelegram()} disabled={working}>
              {working ? "Connecting your business channels..." : "Add & Activate Connection"}
            </button>
            <p className={`text-xs ${connectedPlatforms.has("telegram") ? "text-emerald-300" : "text-white/60"}`}>
              {connectedPlatforms.has("telegram") ? "Connected and ready" : "Not active yet"}
            </p>
          </div>
        </article>

        <article className="glass-card p-4 sm:p-6">
          <h2 className="inline-flex items-center gap-2 font-[var(--font-space-grotesk)] text-xl font-bold">
            <WebchatIcon className="h-5 w-5" />
            Website Widget
          </h2>
          <p className="mt-2 text-sm muted">Embed this script to activate website chat routing.</p>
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
              {widgetIssuing ? "Setting things up..." : "Add & Activate Widget Token"}
            </button>
            {widgetTokenExpiresAt ? (
              <p className="text-xs text-emerald-300">Token valid until: {new Date(widgetTokenExpiresAt).toLocaleString()}</p>
            ) : (
              <p className="text-xs text-white/60">Add your website origin, then activate your widget token.</p>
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

      {status ? <p className="mt-4 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{status}</p> : null}
      {error ? <p className="mt-2 rounded-lg border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p> : null}

      {showConnectionDelayModal ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#020814]/80 px-4">
          <article className="w-full max-w-lg rounded-2xl border border-white/20 bg-[#0d1a34]/95 p-5 shadow-[0_20px_80px_rgba(4,11,24,0.65)] sm:p-6">
            <h3 className="font-[var(--font-space-grotesk)] text-2xl font-bold text-white">Connection Notice</h3>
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
                Proceed Later
              </button>
            </div>
          </article>
        </div>
      ) : null}
    </DashboardShell>
  );
}
