"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type ConsentChoice = "accept_all" | "reject_non_essential" | "customized";

type OptionalPreferenceState = {
  analytics: boolean;
  marketing: boolean;
  personalization: boolean;
};

type ConsentPayload = OptionalPreferenceState & {
  necessary: true;
  choice: ConsentChoice;
  ipHash: string;
  version: string;
  updatedAt: string;
};

const CONSENT_VERSION = "2026.02";
const COOKIE_NAME = "ws_cookie_pref";
const COOKIE_AGE_SECONDS = 60 * 60 * 24 * 365;

const defaultOptionalPreferences: OptionalPreferenceState = {
  analytics: true,
  marketing: true,
  personalization: true,
};

function readCookie(name: string) {
  if (typeof document === "undefined") {
    return null;
  }
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string) {
  if (typeof document === "undefined") {
    return;
  }
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${COOKIE_AGE_SECONDS}; Path=/; SameSite=Lax${secure}`;
}

export function CookieConsentPopup() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [customize, setCustomize] = useState(false);
  const [ipHash, setIpHash] = useState("local");
  const [preferences, setPreferences] = useState<OptionalPreferenceState>(defaultOptionalPreferences);

  const storageKey = useMemo(
    () => `ws-cookie-consent:${CONSENT_VERSION}:${ipHash}`,
    [ipHash],
  );

  useEffect(() => {
    if (pathname !== "/") {
      setOpen(false);
      return;
    }

    let active = true;

    const bootstrap = async () => {
      let resolvedHash = "local";

      try {
        const response = await fetch("/api/consent/ip", { cache: "no-store" });
        if (response.ok) {
          const payload = (await response.json()) as { data?: { ipHash?: string } };
          if (payload?.data?.ipHash) {
            resolvedHash = payload.data.ipHash;
          }
        }
      } catch {
        resolvedHash = "local";
      }

      if (!active) {
        return;
      }

      setIpHash(resolvedHash);
      const localConsent = localStorage.getItem(`ws-cookie-consent:${CONSENT_VERSION}:${resolvedHash}`);
      const cookieConsent = readCookie(COOKIE_NAME);
      if (!localConsent && !cookieConsent) {
        setOpen(true);
      }
    };

    void bootstrap();

    return () => {
      active = false;
    };
  }, [pathname]);

  const persist = (choice: ConsentChoice, optional: OptionalPreferenceState) => {
    const payload: ConsentPayload = {
      necessary: true,
      analytics: optional.analytics,
      marketing: optional.marketing,
      personalization: optional.personalization,
      choice,
      ipHash,
      version: CONSENT_VERSION,
      updatedAt: new Date().toISOString(),
    };

    const serialized = JSON.stringify(payload);
    localStorage.setItem(storageKey, serialized);
    localStorage.setItem("ws-cookie-consent:last", serialized);
    writeCookie(COOKIE_NAME, serialized);
    setOpen(false);
    setCustomize(false);
  };

  if (!open || pathname !== "/") {
    return null;
  }

  return (
    <aside className="cookie-consent-overlay" role="dialog" aria-modal="true" aria-label="Cookie preferences">
      <section className="cookie-consent-card">
        <p className="cookie-consent-kicker">COOKIE PREFERENCES</p>
        <h2 className="cookie-consent-title">Control how Well Streak AI uses cookies</h2>
        <p className="cookie-consent-text">
          We use essential cookies for secure login and workspace continuity. Optional cookies help improve performance,
          personalization, and marketing relevance.
        </p>

        {customize ? (
          <div className="cookie-consent-options">
            <label className="cookie-consent-option">
              <input type="checkbox" checked disabled />
              <span>
                <strong>Essential</strong>
                <small>Required for authentication, security, and platform core functions.</small>
              </span>
            </label>

            <label className="cookie-consent-option">
              <input
                type="checkbox"
                checked={preferences.analytics}
                onChange={(event) =>
                  setPreferences((prev) => ({ ...prev, analytics: event.target.checked }))
                }
              />
              <span>
                <strong>Analytics</strong>
                <small>Helps us measure product performance and improve usability.</small>
              </span>
            </label>

            <label className="cookie-consent-option">
              <input
                type="checkbox"
                checked={preferences.personalization}
                onChange={(event) =>
                  setPreferences((prev) => ({ ...prev, personalization: event.target.checked }))
                }
              />
              <span>
                <strong>Personalization</strong>
                <small>Stores preferences for a smoother and faster user experience.</small>
              </span>
            </label>

            <label className="cookie-consent-option">
              <input
                type="checkbox"
                checked={preferences.marketing}
                onChange={(event) =>
                  setPreferences((prev) => ({ ...prev, marketing: event.target.checked }))
                }
              />
              <span>
                <strong>Marketing</strong>
                <small>Supports relevant offers and campaign attribution.</small>
              </span>
            </label>
          </div>
        ) : null}

        <div className="cookie-consent-actions">
          <button
            type="button"
            className="btn-brand cookie-btn"
            onClick={() => persist("accept_all", { analytics: true, marketing: true, personalization: true })}
          >
            Accept All
          </button>
          <button
            type="button"
            className="btn-ghost cookie-btn"
            onClick={() =>
              persist("reject_non_essential", { analytics: false, marketing: false, personalization: false })
            }
          >
            Reject Optional
          </button>
          {customize ? (
            <button
              type="button"
              className="btn-ghost cookie-btn"
              onClick={() => persist("customized", preferences)}
            >
              Save Preferences
            </button>
          ) : (
            <button type="button" className="btn-ghost cookie-btn" onClick={() => setCustomize(true)}>
              Customize
            </button>
          )}
        </div>

        <p className="cookie-consent-meta">
          Review details in our{" "}
          <Link href="/legal/cookies" className="cookie-consent-link">
            Cookie Policy
          </Link>
          .
        </p>
      </section>
    </aside>
  );
}

