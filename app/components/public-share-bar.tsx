"use client";

import { useMemo, useState } from "react";

type PublicShareBarProps = {
  title: string;
  url: string;
  text: string;
};

function buildShareLinks(title: string, url: string, text: string) {
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(`${title} - ${text}`);
  return {
    x: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    whatsapp: `https://wa.me/?text=${encodedText}%20${encodedUrl}`,
  };
}

export function PublicShareBar({ title, url, text }: PublicShareBarProps) {
  const [copied, setCopied] = useState(false);
  const links = useMemo(() => buildShareLinks(title, url, text), [title, url, text]);
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) {
      return;
    }

    await navigator.share({
      title,
      text,
      url,
    });
  };

  return (
    <div className="rounded-2xl border border-cyan-300/20 bg-cyan-500/10 p-4">
      <p className="text-xs font-semibold tracking-[0.14em] text-cyan-200">DISTRIBUTE THIS PAGE</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-brand px-3 py-2 text-xs font-semibold" onClick={() => void handleCopy()}>
          {copied ? "Copied Link" : "Copy Link"}
        </button>
        {canNativeShare ? (
          <button type="button" className="btn-ghost px-3 py-2 text-xs font-semibold" onClick={() => void handleNativeShare()}>
            Share
          </button>
        ) : null}
        <a href={links.x} target="_blank" rel="noreferrer" className="btn-ghost px-3 py-2 text-xs font-semibold">
          Share on X
        </a>
        <a href={links.linkedin} target="_blank" rel="noreferrer" className="btn-ghost px-3 py-2 text-xs font-semibold">
          Share on LinkedIn
        </a>
        <a href={links.whatsapp} target="_blank" rel="noreferrer" className="btn-ghost px-3 py-2 text-xs font-semibold">
          Share on WhatsApp
        </a>
      </div>
    </div>
  );
}
