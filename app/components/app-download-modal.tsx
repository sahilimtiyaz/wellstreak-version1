"use client";

import { useEffect, useMemo, useState } from "react";

type AppDownloadModalProps = {
  open: boolean;
  onClose: () => void;
};

type ApkStatus = "idle" | "checking" | "available" | "missing";

export function AppDownloadModal({ open, onClose }: AppDownloadModalProps) {
  const apkUrl =
    process.env.NEXT_PUBLIC_ANDROID_APK_URL?.trim() ||
    "/downloads/wellstreak-ai.apk";
  const isSameOriginAsset = apkUrl.startsWith("/");
  const [apkStatus, setApkStatus] = useState<ApkStatus>("idle");

  useEffect(() => {
    if (!open) {
      setApkStatus("idle");
      return;
    }

    if (!isSameOriginAsset) {
      setApkStatus("available");
      return;
    }

    let active = true;

    const verifyApk = async () => {
      setApkStatus("checking");
      try {
        const response = await fetch(apkUrl, {
          method: "HEAD",
          cache: "no-store",
        });
        if (!active) {
          return;
        }
        setApkStatus(response.ok ? "available" : "missing");
      } catch {
        if (!active) {
          return;
        }
        setApkStatus("missing");
      }
    };

    void verifyApk();

    return () => {
      active = false;
    };
  }, [apkUrl, isSameOriginAsset, open]);

  const androidBody = useMemo(() => {
    if (apkStatus === "checking" || apkStatus === "idle") {
      return (
        <p className="text-sm text-white/70">
          Checking Android package availability...
        </p>
      );
    }

    if (apkStatus === "available") {
      return (
        <a
          href={apkUrl}
          download
          className="btn-brand inline-flex px-4 py-2 text-sm font-semibold"
        >
          Download Android App
        </a>
      );
    }

    return (
      <p className="text-sm text-amber-100/88">
        Android APK is not uploaded yet. Add the final package at
        <span className="mx-1 font-semibold text-cyan-100">{apkUrl}</span>
        to enable direct install.
      </p>
    );
  }, [apkStatus, apkUrl]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[91] flex items-center justify-center bg-[#020611]/78 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-cyan-300/20 bg-[linear-gradient(180deg,rgba(8,18,40,0.98),rgba(5,11,24,0.96))] p-6 shadow-[0_24px_90px_rgba(4,12,28,0.66),0_0_34px_rgba(79,209,255,0.16)] animate-[fadeIn_220ms_ease-out] sm:p-7">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
          aria-label="Close app download modal"
        >
          ×
        </button>

        <p className="text-[11px] font-semibold tracking-[0.18em] text-cyan-200">MOBILE ACCESS</p>
        <h2 className="mt-3 font-[var(--font-space-grotesk)] text-2xl font-bold text-white sm:text-3xl">
          Install Well Streak AI
        </h2>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <article className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-100">ANDROID APK</p>
            <p className="mt-2 text-sm text-white/72">
              Install the Android wrapper to access the same web platform inside the app container.
            </p>
            <div className="mt-4">{androidBody}</div>
          </article>

          <article className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-100">iOS</p>
            <p className="mt-2 text-sm text-white/72">
              iOS version coming soon. Access the full platform using your browser for now.
            </p>
            <p className="mt-4 text-xs text-white/58">
              Your signup, login, and dashboard flow remains the same on mobile web.
            </p>
          </article>
        </div>
      </div>
    </div>
  );
}
