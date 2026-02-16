"use client";

import Image from "next/image";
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
    <header className="glass-nav header-shell sticky top-0 z-40">
      <div className="header-glow-line" />
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        <Link href="/" className="flex min-w-0 flex-1 items-center gap-3 sm:flex-none">
          <div className="shine-line logo-shell flex h-10 w-10 items-center justify-center rounded-2xl sm:h-11 sm:w-11">
            <Image
              src="/wellstreak-logo-mark.svg"
              alt="WellStreak AI logo"
              width={44}
              height={44}
              className="logo-mark"
              priority
            />
          </div>
          <div className="min-w-0">
            <p className="truncate font-[var(--font-space-grotesk)] text-base font-bold sm:text-lg">WellStreak AI</p>
            <p className="hidden text-xs text-white/70 sm:block">AI Workforce Platform</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link text-sm font-semibold transition ${active ? "nav-link-active text-white" : "text-white/70 hover:text-white"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link href="/login" className="btn-ghost px-2.5 py-2 text-xs font-semibold sm:px-4 sm:text-sm">
            <span className="sm:hidden">Log in</span>
            <span className="hidden sm:inline">Login</span>
          </Link>
          <Link href="/signup" className="btn-brand px-2.5 py-2 text-xs font-semibold sm:px-4 sm:text-sm">
            <span className="sm:hidden">Trial</span>
            <span className="hidden sm:inline">Start Trial</span>
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 pb-3 md:hidden">
        <nav className="flex gap-2 overflow-x-auto pt-2 text-xs">
          {navItems.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap rounded-full border px-3 py-1.5 font-semibold ${
                  active
                    ? "border-[rgba(79,209,255,0.7)] bg-[rgba(30,167,255,0.24)] text-white"
                    : "border-white/20 bg-white/5 text-white/70"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
