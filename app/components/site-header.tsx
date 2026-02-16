"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/chat", label: "AI Chat" },
  { href: "/pricing", label: "Pricing" },
  { href: "/support", label: "Support" },
];

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="glass-nav sticky top-0 z-40">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-3">
          <div className="shine-line flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand)] to-[var(--brand-2)] text-lg font-bold text-white">
            W
          </div>
          <div>
            <p className="font-[var(--font-space-grotesk)] text-lg font-bold">WellStreak AI</p>
            <p className="text-xs muted">AI Workforce Platform</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-semibold transition ${active ? "text-white" : "text-slate-300 hover:text-white"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost px-4 py-2 text-sm font-semibold">
            Login
          </Link>
          <Link href="/signup" className="btn-brand px-4 py-2 text-sm font-semibold">
            Start Trial
          </Link>
        </div>
      </div>
    </header>
  );
}
