import type { Metadata } from "next";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { CookieConsentPopup } from "@/app/components/cookie-consent-popup";
import { SiteFooter } from "@/app/components/site-footer";
import { SupportAssistant } from "@/app/components/support-assistant";
import Providers from "@/app/providers";
import "./globals.css";

const canonicalUrl = "https://wellstreakai.com";
const gaMeasurementId =
  process.env.NEXT_PUBLIC_GA_ID ??
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ??
  null;

export const metadata: Metadata = {
  metadataBase: new URL(canonicalUrl),
  title: {
    default: "Well Streak AI | AI Workforce Automation Platform",
    template: "%s | Well Streak AI",
  },
  description:
    "Hire, train, and deploy Sales, Support, and HR AI employees across web and messaging platforms.",
  applicationName: "Well Streak AI",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    url: canonicalUrl,
    siteName: "Well Streak AI",
    title: "Well Streak AI — Hire Your AI Team",
    description:
      "Build your AI workforce with role-based Sales, Support, and HR employees across WhatsApp, Instagram, website chat, and more.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Well Streak AI — Hire Your AI Team",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Well Streak AI — Hire Your AI Team",
    description:
      "Hire, train, and deploy AI employees with structured control and enterprise-grade automation.",
    images: ["/twitter-image"],
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GSC_VERIFICATION ?? process.env.GSC_VERIFICATION ?? undefined,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <div aria-hidden className="laser-bg">
          <div className="laser-floor" />
          <div className="laser-haze" />
          <div className="laser-core" />
          <div className="laser-crown" />

          <div className="ai-sentinel">
            <div className="ai-halo" />
            <div className="ai-head">
              <div className="ai-faceplate" />
              <div className="ai-grid" />
              <div className="ai-eye ai-eye-left">
                <span className="ai-eye-core" />
              </div>
              <div className="ai-eye ai-eye-right">
                <span className="ai-eye-core" />
              </div>
              <div className="ai-mouth" />
              <div className="ai-scan-line" />
              <div className="ai-face-laser ai-face-laser-a" />
              <div className="ai-face-laser ai-face-laser-b" />
            </div>
            <div className="ai-neck" />
            <div className="ai-shoulder ai-shoulder-left" />
            <div className="ai-shoulder ai-shoulder-right" />
            <div className="ai-torso-shell">
              <div className="ai-core-ring" />
              <div className="ai-core-reactor" />
            </div>
          </div>

          <div className="ai-eye-beam ai-eye-beam-left ai-eye-beam-left-1" />
          <div className="ai-eye-beam ai-eye-beam-right ai-eye-beam-right-1" />
          <div className="ai-eye-beam ai-eye-beam-left ai-eye-beam-left-2" />
          <div className="ai-eye-beam ai-eye-beam-right ai-eye-beam-right-2" />
          <div className="ai-eye-beam ai-eye-beam-left ai-eye-beam-left-3" />
          <div className="ai-eye-beam ai-eye-beam-right ai-eye-beam-right-3" />
          <div className="laser-beam laser-beam-a" />
          <div className="laser-beam laser-beam-b" />
          <div className="laser-beam laser-beam-c" />
          <div className="laser-beam laser-beam-d" />
          <div className="laser-column laser-column-a" />
          <div className="laser-column laser-column-b" />
        </div>

        <Providers>
          <div className="app-shell">
            {children}
            <SiteFooter />
          </div>
          <CookieConsentPopup />
          <SupportAssistant />
        </Providers>

        {gaMeasurementId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaMeasurementId}', {
  page_path: window.location.pathname,
  anonymize_ip: true
});`}
            </Script>
          </>
        ) : null}
        <Analytics />
      </body>
    </html>
  );
}

