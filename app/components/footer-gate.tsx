"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";
import { SiteFooter } from "@/app/components/site-footer";

const HIDE_FOOTER_PREFIXES = ["/dashboard", "/chat", "/admin", "/auth", "/payment", "/security"];

function shouldHideFooter(pathname: string | null): boolean {
  if (!pathname) return false;
  const normalized = pathname.endsWith("/") && pathname !== "/" ? pathname.slice(0, -1) : pathname;
  return HIDE_FOOTER_PREFIXES.some((prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`));
}

export function FooterGate() {
  const pathname = usePathname();
  const hidden = useMemo(() => shouldHideFooter(pathname), [pathname]);

  if (hidden) return null;
  return <SiteFooter />;
}

