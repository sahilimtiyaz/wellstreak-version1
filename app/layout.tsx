import type { Metadata } from "next";
import { SiteFooter } from "@/app/components/site-footer";
import Providers from "@/app/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "WellStreak-io | AI Workforce Automation Platform",
  description:
    "Hire, train, and deploy Sales, Support, and HR AI employees across web and messaging platforms.",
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
        </Providers>
      </body>
    </html>
  );
}
