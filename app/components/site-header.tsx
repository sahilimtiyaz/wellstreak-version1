"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  invalidateClientCompanyContextCache,
  loadClientCompanyContext,
  type ClientCompanyContext,
} from "@/lib/client-context";
import { supabase } from "@/lib/supabase";

type NavItem = {
  href: string;
  label: string;
  children?: Array<{
    href: string;
    label: string;
  }>;
};

function initials(name: string | null | undefined) {
  const safe = (name ?? "").trim();
  if (!safe) {
    return "WS";
  }
  const parts = safe.split(/\s+/).slice(0, 2);
  return parts.map((item) => item[0]?.toUpperCase() ?? "").join("");
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [context, setContext] = useState<ClientCompanyContext | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const isAuthenticated = Boolean(context?.userId);
  const hasWorkspace = Boolean(context?.companyId);
  const isWorkspaceArea = pathname.startsWith("/dashboard") || pathname.startsWith("/chat");
  const hasInactiveSubscription = Boolean(
    context?.subscriptionStatus && ["expired", "cancelled", "past_due"].includes(context.subscriptionStatus),
  );

  const navItems = useMemo<NavItem[]>(() => {
    if (!authReady) {
      return [];
    }

    if (isAuthenticated && hasWorkspace) {
      return [
        { href: "/dashboard", label: "Dashboard" },
        { href: "/chat", label: "AI Chat" },
        { href: "/dashboard/agents/new", label: "Hire Employee" },
        { href: "/dashboard/agents/train", label: "Train Employee" },
        { href: "/dashboard/integrations", label: "Integrations" },
        { href: "/dashboard/referrals", label: "Referrals" },
        { href: "/dashboard/analytics", label: "Analytics" },
        { href: "/dashboard/reports", label: "Reports" },
        { href: "/dashboard/billing", label: "Billing" },
        { href: "/dashboard/settings", label: "Settings" },
      ];
    }

    if (isWorkspaceArea) {
      return [];
    }

    return [
      { href: "/", label: "Home" },
      { href: "/about", label: "About" },
      {
        href: "/tools",
        label: "Tools",
        children: [
          { href: "/tools", label: "All Tools" },
          { href: "/tools#fast", label: "Fast Simple Tools" },
          { href: "/tools#deep", label: "Deep Professional Tools" },
        ],
      },
      { href: "/blog", label: "Blog" },
      { href: "/pricing", label: "Pricing" },
      { href: "/contact", label: "Contact" },
    ];
  }, [authReady, isAuthenticated, hasWorkspace, isWorkspaceArea]);

  useEffect(() => {
    let active = true;

    const hydrateAuth = async (forceRefresh = false) => {
      try {
        const ctx = await loadClientCompanyContext({ forceRefresh });
        if (!active) {
          return;
        }
        setContext(ctx);
        setAuthReady(true);
      } catch {
        if (!active) {
          return;
        }
        setContext(null);
        setAuthReady(true);
      }
    };

    void hydrateAuth();

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) {
        return;
      }

      if (!session) {
        invalidateClientCompanyContextCache();
        setContext(null);
        setAuthReady(true);
        return;
      }

      invalidateClientCompanyContextCache();
      void hydrateAuth(true);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onWindowClick = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target || !menuRef.current?.contains(target)) {
        setMenuOpen(false);
      }
    };

    window.addEventListener("mousedown", onWindowClick);
    return () => window.removeEventListener("mousedown", onWindowClick);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setMenuOpen(false);
    invalidateClientCompanyContextCache();
    setContext(null);
    router.push("/");
    router.refresh();
  };

  const dashboardHref = hasWorkspace
    ? hasInactiveSubscription
      ? "/dashboard/billing"
      : "/dashboard"
    : "/signup";
  const profileName = context?.fullName ?? "Workspace Owner";
  const profileRole = context?.role ? context.role.toUpperCase() : "OWNER";

  return (
    <header className="glass-nav header-shell sticky top-0 z-40">
      <div className="header-glow-line" />
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        <Link href="/" className="flex min-w-0 flex-1 items-center gap-3 sm:flex-none">
          <div className="shine-line logo-shell flex h-10 w-10 items-center justify-center rounded-2xl sm:h-11 sm:w-11">
            <Image
              src="/wellstreak-logo-mark.svg"
              alt="Well Streak AI logo"
              width={44}
              height={44}
              className="logo-mark"
              priority
            />
          </div>
          <div className="min-w-0">
            <p className="truncate font-[var(--font-space-grotesk)] text-base font-bold sm:text-lg">Well Streak AI</p>
            <p className="hidden text-xs text-white/70 sm:block">AI Workforce Platform</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {!authReady
            ? Array.from({ length: 5 }).map((_, index) => (
                <span
                  key={`nav-skeleton-${index}`}
                  className="h-4 w-16 animate-pulse rounded-full bg-white/10"
                  aria-hidden
                />
              ))
            : navItems.map((item) => {
                const active = pathname === item.href || (item.href === "/tools" && pathname.startsWith("/tools"));
                if (!item.children?.length) {
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`nav-link text-sm font-semibold transition ${active ? "nav-link-active text-white" : "text-white/70 hover:text-white"}`}
                    >
                      {item.label}
                    </Link>
                  );
                }

                return (
                  <div key={item.href} className="group relative">
                    <Link
                      href={item.href}
                      className={`nav-link inline-flex items-center gap-1 text-sm font-semibold transition ${
                        active ? "nav-link-active text-white" : "text-white/70 hover:text-white"
                      }`}
                    >
                      {item.label}
                      <span className="text-[10px]">▼</span>
                    </Link>
                    <div className="invisible absolute left-0 top-[calc(100%+0.35rem)] z-50 w-56 rounded-xl border border-white/15 bg-[#08162f]/95 p-2 opacity-0 shadow-[0_16px_42px_rgba(1,8,20,0.56)] transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          className="block rounded-lg px-3 py-2 text-xs font-semibold text-white/80 transition hover:bg-white/10 hover:text-cyan-100"
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {!authReady ? (
            <div className="h-9 w-24 rounded-xl border border-white/15 bg-white/5 sm:h-10 sm:w-32" />
          ) : !isAuthenticated ? (
            <>
              <Link href="/login" className="btn-ghost px-2.5 py-2 text-xs font-semibold sm:px-4 sm:text-sm">
                <span className="sm:hidden">Log in</span>
                <span className="hidden sm:inline">Login</span>
              </Link>
              <Link href="/signup" className="btn-brand px-2.5 py-2 text-xs font-semibold sm:px-4 sm:text-sm">
                <span className="sm:hidden">Trial</span>
                <span className="hidden sm:inline">Start Trial</span>
              </Link>
            </>
          ) : (
            <>
              <Link href={dashboardHref} className="btn-brand px-2.5 py-2 text-xs font-semibold sm:px-4 sm:text-sm">
                {hasWorkspace ? (
                  hasInactiveSubscription ? (
                    <>
                      <span className="sm:hidden">Billing</span>
                      <span className="hidden sm:inline">Open Billing</span>
                    </>
                  ) : (
                    <>
                      <span className="sm:hidden">Open</span>
                      <span className="hidden sm:inline">Open Workspace</span>
                    </>
                  )
                ) : (
                  <>
                    <span className="sm:hidden">Setup</span>
                    <span className="hidden sm:inline">Complete Setup</span>
                  </>
                )}
              </Link>

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  className="profile-trigger"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-label="Open profile menu"
                >
                  <span className="profile-avatar">{initials(profileName)}</span>
                  <span className="hidden max-w-32 truncate text-left text-xs font-semibold text-white/90 sm:block">
                    {profileName}
                  </span>
                </button>

                {menuOpen ? (
                  <div className="profile-menu">
                    <p className="px-3 py-2 text-[11px] font-semibold tracking-[0.12em] text-white/60">{profileRole}</p>
                    <p className="border-b border-white/10 px-3 pb-2 text-xs text-white/70">
                      {hasWorkspace ? "Workspace connected" : "Workspace setup pending"}
                    </p>
                    <Link href={dashboardHref} className="profile-menu-item">
                      {hasWorkspace ? "Dashboard" : "Create Workspace"}
                    </Link>
                    {hasWorkspace ? (
                      <Link href="/dashboard/billing" className="profile-menu-item">
                        Billing
                      </Link>
                    ) : null}
                    {hasWorkspace ? (
                      <Link href="/dashboard/agents/train" className="profile-menu-item">
                        Train Employee
                      </Link>
                    ) : null}
                    {hasWorkspace ? (
                      <Link href="/dashboard/referrals" className="profile-menu-item">
                        Referrals
                      </Link>
                    ) : null}
                    {hasWorkspace ? (
                      <Link href="/chat" className="profile-menu-item">
                        AI Chat
                      </Link>
                    ) : null}
                    <button type="button" onClick={() => void handleLogout()} className="profile-menu-item w-full text-left">
                      Logout
                    </button>
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="border-t border-white/10 px-4 pb-3 md:hidden">
        <nav className="flex gap-2 overflow-x-auto pt-2 text-xs">
          {!authReady
            ? Array.from({ length: 4 }).map((_, index) => (
                <span
                  key={`mobile-nav-skeleton-${index}`}
                  className="h-7 w-20 animate-pulse rounded-full border border-white/10 bg-white/5"
                  aria-hidden
                />
              ))
            : navItems.map((item) => {
                const active = pathname === item.href || (item.href === "/tools" && pathname.startsWith("/tools"));
                if (!item.children?.length) {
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
                }

                return (
                  <div key={item.href} className="flex gap-2">
                    <Link
                      href={item.href}
                      className={`whitespace-nowrap rounded-full border px-3 py-1.5 font-semibold ${
                        active
                          ? "border-[rgba(79,209,255,0.7)] bg-[rgba(30,167,255,0.24)] text-white"
                          : "border-white/20 bg-white/5 text-white/70"
                      }`}
                    >
                      Tools
                    </Link>
                    {item.children.map((child) => (
                      <Link
                        key={child.href}
                        href={child.href}
                        className="whitespace-nowrap rounded-full border border-white/20 bg-white/5 px-3 py-1.5 font-semibold text-white/70"
                      >
                        {child.label.replace(" Tools", "")}
                      </Link>
                    ))}
                  </div>
                );
              })}
        </nav>
      </div>
    </header>
  );
}

