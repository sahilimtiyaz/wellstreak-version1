"use client";

import Link from "next/link";
import { SiteHeader } from "@/app/components/site-header";

type ToolsShellProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  kicker?: string;
};

export function ToolsShell({
  title,
  subtitle,
  children,
  kicker = "AI OPERATIONS INTELLIGENCE TOOLS",
}: ToolsShellProps) {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">{kicker}</p>
          <h1 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">{title}</h1>
          <p className="mt-3 max-w-3xl text-sm muted sm:text-base">{subtitle}</p>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/tools" className="btn-ghost px-3 py-2 text-xs font-semibold">
              All Tools
            </Link>
            <Link href="/tools#fast" className="btn-ghost px-3 py-2 text-xs font-semibold">
              Fast Simple Tools
            </Link>
            <Link href="/tools#deep" className="btn-ghost px-3 py-2 text-xs font-semibold">
              Deep Professional Tools
            </Link>
            <Link href="/#ai-revenue-leakage-audit" className="btn-ghost px-3 py-2 text-xs font-semibold">
              Main Revenue Audit
            </Link>
            <Link href="/blog" className="btn-ghost px-3 py-2 text-xs font-semibold">
              Blog
            </Link>
            <Link href="/" className="btn-ghost px-3 py-2 text-xs font-semibold">
              Home
            </Link>
          </div>
        </section>

        <section className="mt-6">{children}</section>
      </main>
    </div>
  );
}
