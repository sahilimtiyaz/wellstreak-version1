"use client";

import { useMemo, useState } from "react";
import { generateSeoToolOutput } from "@/lib/seo-expansion";

type AiGeneratorToolClientProps = {
  slug: string;
  title: string;
  description: string;
  promptLabel: string;
  placeholder: string;
};

export function AiGeneratorToolClient({ slug, title, description, promptLabel, placeholder }: AiGeneratorToolClientProps) {
  const [input, setInput] = useState("");

  const output = useMemo(() => generateSeoToolOutput(slug, input.trim()), [input, slug]);

  return (
    <section className="glass-card p-6 sm:p-7">
      <p className="text-xs font-semibold tracking-[0.14em] text-cyan-200">FREE AI TOOL</p>
      <h2 className="mt-3 font-[var(--font-space-grotesk)] text-2xl font-bold sm:text-3xl">{title}</h2>
      <p className="mt-3 text-sm muted sm:text-base">{description}</p>

      <label className="mt-5 block text-sm font-semibold text-white">{promptLabel}</label>
      <textarea
        value={input}
        onChange={(event) => setInput(event.target.value)}
        placeholder={placeholder}
        className="input mt-3 min-h-[140px] w-full resize-y"
      />

      <div className="mt-6 rounded-2xl border border-cyan-300/20 bg-cyan-500/10 p-4 sm:p-5">
        <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">GENERATED OUTPUT</p>
        <pre className="mt-3 whitespace-pre-wrap text-sm text-white/90">{output}</pre>
      </div>
    </section>
  );
}
