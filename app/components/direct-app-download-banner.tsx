"use client";

type DirectAppDownloadBannerProps = {
  visible: boolean;
  onDownloadClick: () => void;
  onClose: () => void;
};

export function DirectAppDownloadBanner({
  visible,
  onDownloadClick,
  onClose,
}: DirectAppDownloadBannerProps) {
  if (!visible) {
    return null;
  }

  return (
    <div className="sticky top-0 z-[60] border-b border-cyan-300/16 bg-[linear-gradient(90deg,rgba(6,12,28,0.98),rgba(7,18,42,0.94),rgba(4,11,27,0.98))] backdrop-blur-xl">
      <div className="mx-auto flex min-h-[46px] w-full max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <p className="min-w-0 flex-1 text-[11px] font-medium text-cyan-50/88 sm:text-sm">
          Download the Well Streak AI mobile app for faster access to your AI workforce.
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onDownloadClick}
            className="rounded-full border border-cyan-300/35 bg-cyan-500/14 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 transition hover:border-cyan-200/45 hover:bg-cyan-500/20 sm:text-xs"
          >
            Download App
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/5 text-sm text-white/70 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
            aria-label="Close app download banner"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}
