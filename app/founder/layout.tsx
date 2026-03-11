import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Founder Command Center",
  description: "Private WellStreak AI founder monitoring panel.",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
      "max-snippet": 0,
      "max-image-preview": "none",
      "max-video-preview": 0,
    },
  },
  manifest: "/founder.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Founder Center",
    statusBarStyle: "black-translucent",
  },
};

export default function FounderLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
