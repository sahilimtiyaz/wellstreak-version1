"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PublicShareBar } from "@/app/components/public-share-bar";
import { trackPublicSeoEvent } from "@/lib/public-seo-events";

type DemoRole = "sales" | "support" | "hr";

const ROLE_COPY: Record<
  DemoRole,
  {
    title: string;
    helper: string;
    placeholder: string;
  }
> = {
  sales: {
    title: "AI Sales Agent",
    helper: "Shows how a sales AI employee qualifies intent and moves the conversation toward a next step.",
    placeholder: "Example: I want pricing for your AI workforce platform",
  },
  support: {
    title: "AI Support Employee",
    helper: "Shows how a support AI employee acknowledges the issue and asks for the next diagnostic detail.",
    placeholder: "Example: My order is delayed and I need help",
  },
  hr: {
    title: "AI HR Employee",
    helper: "Shows how an HR AI employee screens applicants with one relevant question at a time.",
    placeholder: "Example: I want to apply for a React developer role",
  },
};

function buildRoleResponse(role: DemoRole, input: string) {
  const text = input.trim();
  if (!text) {
    return "Type a message to see the demo response.";
  }

  if (role === "sales") {
    if (/price|pricing|cost|quote/i.test(text)) {
      return "Sure. Which product or workflow are you asking about?";
    }
    if (/demo|call|meeting|book/i.test(text)) {
      return "Understood. Is this for your business or a client workflow?";
    }
    return "Got it. What outcome are you trying to improve first?";
  }

  if (role === "support") {
    if (/order|ticket|issue|problem|error|delayed/i.test(text)) {
      return "I understand. Please share the order or ticket reference so I can check the next step.";
    }
    if (/refund|complaint/i.test(text)) {
      return "Understood. When did this issue start?";
    }
    return "I can help with that. What is the main issue you need resolved first?";
  }

  if (/apply|job|role|opening|position/i.test(text)) {
    return "Sure. Which role are you applying for?";
  }
  if (/react|node|python|experience/i.test(text)) {
    return "Thanks. How many years of experience do you have with that stack?";
  }
  return "Understood. Which role or skill area should I evaluate first?";
}

export function AiEmployeeDemoClient() {
  const [role, setRole] = useState<DemoRole>("sales");
  const [input, setInput] = useState("");

  const response = useMemo(() => buildRoleResponse(role, input), [role, input]);
  const shareUrl = "https://wellstreakai.com/ai-employee-demo";

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section className="space-y-4">
        <article className="glass-card p-6 sm:p-7">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(ROLE_COPY) as DemoRole[]).map((entry) => (
              <button
                key={entry}
                type="button"
                className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                  role === entry
                    ? "border-cyan-300/70 bg-cyan-500/10 text-cyan-100"
                    : "border-white/15 bg-white/5 text-white/75"
                }`}
                onClick={() => setRole(entry)}
              >
                {ROLE_COPY[entry].title}
              </button>
            ))}
          </div>

          <p className="mt-4 text-sm text-white/75">{ROLE_COPY[role].helper}</p>

          <label className="mt-5 block text-sm font-semibold text-white">Try the demo conversation</label>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={ROLE_COPY[role].placeholder}
            className="input mt-3 min-h-[140px] w-full resize-y"
          />

          <div className="mt-5 rounded-2xl border border-white/10 bg-[#0c1529] p-4">
            <p className="text-xs font-semibold tracking-[0.12em] text-cyan-200">DEMO RESPONSE</p>
            <p className="mt-3 text-sm text-white/85">{response}</p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="/signup"
              className="btn-brand px-4 py-2 text-sm font-semibold"
              onClick={() => {
                void trackPublicSeoEvent("seo_tool_cta_clicked", {
                  slug: "ai-employee-demo",
                  role,
                });
              }}
            >
              Start Free Trial
            </Link>
            <Link href="/demo-transcripts" className="btn-ghost px-4 py-2 text-sm font-semibold">
              View Demo Transcripts
            </Link>
          </div>
        </article>

        <PublicShareBar
          title="AI Employee Demo"
          url={shareUrl}
          text="Interactive public demo showing how Well Streak AI handles sales, support, and HR conversations."
        />
      </section>

      <aside className="space-y-4">
        <section className="glass-card p-5">
          <h2 className="font-[var(--font-space-grotesk)] text-xl font-semibold">What this page demonstrates</h2>
          <ul className="mt-3 space-y-2 text-sm text-white/75">
            <li className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">One-question conversation flow</li>
            <li className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">Role-specific tone and intent handling</li>
            <li className="rounded-xl border border-white/10 bg-[#0c1529] px-3 py-2">Public trial surface for search visitors</li>
          </ul>
        </section>
      </aside>
    </div>
  );
}
