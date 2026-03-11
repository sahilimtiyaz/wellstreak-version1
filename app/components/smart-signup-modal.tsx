"use client";

type SmartSignupModalProps = {
  open: boolean;
  onStartTrial: () => void;
  onClose: () => void;
};

export function SmartSignupModal({ open, onStartTrial, onClose }: SmartSignupModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#020611]/74 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-cyan-300/20 bg-[linear-gradient(180deg,rgba(8,18,40,0.98),rgba(5,11,24,0.96))] p-6 shadow-[0_24px_90px_rgba(4,12,28,0.66),0_0_34px_rgba(79,209,255,0.16)] animate-[fadeIn_220ms_ease-out] sm:p-7">
        <div className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/70 to-transparent" />
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:border-white/20 hover:bg-white/10 hover:text-white"
          aria-label="Close signup prompt"
        >
          ×
        </button>

        <p className="text-[11px] font-semibold tracking-[0.18em] text-cyan-200">AI WORKFORCE ACCESS</p>
        <h2 className="mt-3 font-[var(--font-space-grotesk)] text-2xl font-bold text-white sm:text-3xl">
          Launch Your AI Workforce in Minutes
        </h2>
        <p className="mt-3 text-sm leading-6 text-white/72 sm:text-base">
          Create your workspace and deploy AI employees for Sales, Support, and HR to automate conversations and grow revenue.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={onStartTrial} className="btn-brand flex-1 px-5 py-3 text-sm font-semibold">
            Start Free Trial
          </button>
          <button type="button" onClick={onClose} className="btn-ghost flex-1 px-5 py-3 text-sm font-semibold">
            Continue Browsing
          </button>
        </div>
      </div>
    </div>
  );
}
