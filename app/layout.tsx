import type { Metadata } from "next";
import { Manrope, Space_Grotesk } from "next/font/google";
import { SiteFooter } from "@/app/components/site-footer";
import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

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
      <body className={`${manrope.variable} ${spaceGrotesk.variable} antialiased`}>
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

          <div className="ai-eye-beam ai-eye-beam-left" />
          <div className="ai-eye-beam ai-eye-beam-right" />
          <div className="laser-beam laser-beam-a" />
          <div className="laser-beam laser-beam-b" />
          <div className="laser-beam laser-beam-c" />
          <div className="laser-beam laser-beam-d" />
          <div className="laser-column laser-column-a" />
          <div className="laser-column laser-column-b" />
        </div>

        <div className="app-shell">
          {children}
          <SiteFooter />
        </div>
      </body>
    </html>
  );
}
