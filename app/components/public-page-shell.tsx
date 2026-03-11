import type { ReactNode } from "react";
import { SiteHeader } from "@/app/components/site-header";

type PublicPageShellProps = {
  title: string;
  subtitle: string;
  kicker?: string;
  children: ReactNode;
};

export function PublicPageShell({
  title,
  subtitle,
  kicker = "WELL STREAK AI DISTRIBUTION ENGINE",
  children,
}: PublicPageShellProps) {
  return (
    <div className="min-h-screen grid-overlay">
      <SiteHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <section className="glass-card p-6 sm:p-8">
          <p className="text-xs font-semibold tracking-[0.16em] text-cyan-200">{kicker}</p>
          <h1 className="mt-3 font-[var(--font-space-grotesk)] text-3xl font-bold sm:text-5xl">{title}</h1>
          <p className="mt-3 max-w-4xl text-sm muted sm:text-base">{subtitle}</p>
        </section>

        <section className="mt-6">{children}</section>
      </main>
    </div>
  );
}
