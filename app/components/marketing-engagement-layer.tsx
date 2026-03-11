"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadClientCompanyContext } from "@/lib/client-context";
import { trackMarketingEvent } from "@/lib/marketing-events";

const SmartSignupModal = dynamic(
  () =>
    import("@/app/components/smart-signup-modal").then(
      (mod) => mod.SmartSignupModal,
    ),
  { ssr: false },
);

const DirectAppDownloadBanner = dynamic(
  () =>
    import("@/app/components/direct-app-download-banner").then(
      (mod) => mod.DirectAppDownloadBanner,
    ),
  { ssr: false },
);

const AppDownloadModal = dynamic(
  () =>
    import("@/app/components/app-download-modal").then(
      (mod) => mod.AppDownloadModal,
    ),
  { ssr: false },
);

const SIGNUP_PROMPT_KEY = "signupPromptHidden";
const SIGNUP_PROMPT_UNTIL_KEY = "signupPromptHiddenUntil";
const APP_BANNER_KEY = "appBannerHidden";
const APP_BANNER_UNTIL_KEY = "appBannerHiddenUntil";
const APP_BANNER_BODY_CLASS = "has-app-download-banner";
const DAY_MS = 24 * 60 * 60 * 1000;

function hasActiveHideWindow(flagKey: string, untilKey: string) {
  const hidden = localStorage.getItem(flagKey) === "true";
  const rawUntil = localStorage.getItem(untilKey);
  const hiddenUntil = rawUntil ? Number.parseInt(rawUntil, 10) : 0;

  if (hidden && hiddenUntil > Date.now()) {
    return true;
  }

  if (hidden || hiddenUntil) {
    localStorage.removeItem(flagKey);
    localStorage.removeItem(untilKey);
  }

  return false;
}

function setHideWindow(flagKey: string, untilKey: string, durationMs: number) {
  localStorage.setItem(flagKey, "true");
  localStorage.setItem(untilKey, String(Date.now() + durationMs));
}

function isMarketingPath(pathname: string) {
  const excludedPrefixes = [
    "/dashboard",
    "/chat",
    "/login",
    "/signup",
    "/auth",
    "/admin",
    "/founder",
    "/payment",
    "/api",
  ];

  return !excludedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function MarketingEngagementLayer() {
  const pathname = usePathname();
  const router = useRouter();
  const [authResolved, setAuthResolved] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [signupModalVisible, setSignupModalVisible] = useState(false);
  const [downloadModalVisible, setDownloadModalVisible] = useState(false);
  const shownRef = useRef(false);
  const marketingPage = useMemo(() => isMarketingPath(pathname), [pathname]);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      try {
        const context = await loadClientCompanyContext();
        if (!active) {
          return;
        }
        setIsLoggedIn(Boolean(context?.userId));
      } catch {
        if (!active) {
          return;
        }
        setIsLoggedIn(false);
      } finally {
        if (active) {
          setAuthResolved(true);
        }
      }
    };

    void bootstrap();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!marketingPage) {
      setBannerVisible(false);
      return;
    }

    const hidden = hasActiveHideWindow(APP_BANNER_KEY, APP_BANNER_UNTIL_KEY);
    setBannerVisible(!hidden);
  }, [marketingPage, pathname]);

  useEffect(() => {
    document.body.classList.toggle(APP_BANNER_BODY_CLASS, marketingPage && bannerVisible);
    return () => {
      document.body.classList.remove(APP_BANNER_BODY_CLASS);
    };
  }, [bannerVisible, marketingPage]);

  useEffect(() => {
    shownRef.current = false;
    setSignupModalVisible(false);

    if (!marketingPage || !authResolved || isLoggedIn) {
      return;
    }

    if (hasActiveHideWindow(SIGNUP_PROMPT_KEY, SIGNUP_PROMPT_UNTIL_KEY)) {
      return;
    }

    const revealModal = (reason: "time" | "scroll") => {
      if (shownRef.current) {
        return;
      }
      shownRef.current = true;
      setSignupModalVisible(true);
      void trackMarketingEvent("signup_modal_shown", { pathname, reason });
    };

    const timeout = window.setTimeout(() => revealModal("time"), 6_000);
    const onScroll = () => {
      const scrollableHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollableHeight <= 0) {
        return;
      }
      const progress = window.scrollY / scrollableHeight;
      if (progress >= 0.4) {
        revealModal("scroll");
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("scroll", onScroll);
    };
  }, [authResolved, isLoggedIn, marketingPage, pathname]);

  const closeSignupModal = () => {
    setHideWindow(SIGNUP_PROMPT_KEY, SIGNUP_PROMPT_UNTIL_KEY, DAY_MS);
    setSignupModalVisible(false);
    void trackMarketingEvent("signup_modal_closed", { pathname });
  };

  const handleStartTrial = () => {
    void trackMarketingEvent("signup_modal_clicked", { pathname });
    setSignupModalVisible(false);
    router.push("/signup");
  };

  const closeBanner = () => {
    setHideWindow(APP_BANNER_KEY, APP_BANNER_UNTIL_KEY, 7 * DAY_MS);
    setBannerVisible(false);
  };

  const openDownloadModal = () => {
    setDownloadModalVisible(true);
    void trackMarketingEvent("app_download_clicked", { pathname });
  };

  if (!marketingPage) {
    return null;
  }

  return (
    <>
      <DirectAppDownloadBanner
        visible={bannerVisible}
        onDownloadClick={openDownloadModal}
        onClose={closeBanner}
      />
      <SmartSignupModal
        open={signupModalVisible}
        onStartTrial={handleStartTrial}
        onClose={closeSignupModal}
      />
      <AppDownloadModal
        open={downloadModalVisible}
        onClose={() => setDownloadModalVisible(false)}
      />
    </>
  );
}
