"use client";

import { MessageCircle, X } from "lucide-react";
import { useEffect, useState } from "react";

export function BlogWhatsAppTrigger() {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      if (dismissed) {
        return;
      }
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollableHeight <= 0) {
        return;
      }
      const progress = window.scrollY / scrollableHeight;
      if (progress >= 0.7) {
        setVisible(true);
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [dismissed]);

  if (dismissed) {
    return null;
  }

  return (
    <div
      className={`fixed bottom-24 left-4 z-[60] w-[min(360px,calc(100vw-1.5rem))] rounded-xl border border-cyan-300/30 bg-[#071733]/92 p-3 shadow-[0_18px_42px_rgba(4,10,22,0.62)] backdrop-blur transition-all duration-300 sm:left-6 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
      aria-live="polite"
    >
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="absolute right-2 top-2 rounded-md p-1 text-white/65 transition hover:bg-white/10 hover:text-white"
        aria-label="Close WhatsApp prompt"
      >
        <X size={14} />
      </button>
      <p className="pr-8 text-sm text-white/80">Need a custom AI workforce strategy?</p>
      <a
        href="https://wa.me/919625203491?text=Hello%20WellStreak%20AI,%20I%20need%20a%20custom%20AI%20workforce%20strategy."
        target="_blank"
        rel="noreferrer"
        className="btn-ghost mt-3 inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold"
      >
        <MessageCircle size={14} />
        Chat on WhatsApp
      </a>
    </div>
  );
}
