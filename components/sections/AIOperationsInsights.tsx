"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type InsightCard = {
  href: string;
  title: string;
  excerpt: string;
};

const fallbackInsights: InsightCard[] = [
  {
    href: "/blog/complete-guide-to-ai-employees",
    title: "Complete Guide to AI Employees",
    excerpt: "Frameworks, KPI design, and deployment structure for role-based AI operations.",
  },
  {
    href: "/blog/building-an-ai-operations-layer",
    title: "Building an AI Operations Layer",
    excerpt: "How growth teams operationalize AI workflows across Sales, HR, and Support.",
  },
  {
    href: "/blog/ai-workforce-for-smes",
    title: "AI Workforce for SMEs",
    excerpt: "Practical implementation path for small and mid-market businesses scaling operations.",
  },
];

function normalizeText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function AIOperationsInsights() {
  const [insights, setInsights] = useState<InsightCard[]>(fallbackInsights);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const response = await fetch("/blog", { cache: "no-store" });
        if (!response.ok) {
          throw new Error("Failed to load blog page");
        }
        const html = await response.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, "text/html");
        const readLinks = Array.from(doc.querySelectorAll('a[href^="/blog/"]')).filter(
          (node) => normalizeText(node.textContent ?? "").toLowerCase() === "read article",
        );

        const extracted: InsightCard[] = readLinks
          .slice(0, 3)
          .map((node) => {
            const article = node.closest("article");
            const title = normalizeText(article?.querySelector("h2")?.textContent ?? "");
            const excerpt = normalizeText(article?.querySelector("p.mt-2.muted, p.muted")?.textContent ?? "");
            const href = node.getAttribute("href") ?? "";
            return { href, title, excerpt };
          })
          .filter((item) => Boolean(item.href && item.title && item.excerpt));

        if (active && extracted.length >= 3) {
          setInsights(extracted);
        }
      } catch {
        if (active) {
          setInsights(fallbackInsights);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mt-20">
      <p className="text-xs font-semibold tracking-[0.16em] text-blue-300">AUTHORITY CONTENT</p>
      <h2 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-4xl">AI Operations Insights</h2>
      <p className="mt-3 max-w-3xl text-sm muted sm:text-base">
        Fresh operating frameworks for AI Sales, AI HR, AI Support, and revenue optimization execution.
      </p>

      <div className="mt-7 grid gap-4 md:grid-cols-3">
        {insights.map((item) => (
          <article key={item.href} className="glass-card p-5">
            <h3 className="font-[var(--font-space-grotesk)] text-xl font-semibold">{item.title}</h3>
            <p className="mt-2 text-sm muted">{item.excerpt}</p>
            <Link href={item.href} className="btn-ghost mt-4 inline-flex px-3 py-2 text-xs font-semibold">
              Read more
            </Link>
          </article>
        ))}
      </div>

      {loading ? <p className="mt-3 text-xs text-white/60">Refreshing latest insights...</p> : null}
    </section>
  );
}

