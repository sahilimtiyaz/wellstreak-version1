import type { Metadata } from "next";
import { Manrope, Space_Grotesk } from "next/font/google";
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
          <div className="laser-beam laser-beam-a" />
          <div className="laser-beam laser-beam-b" />
          <div className="laser-beam laser-beam-c" />
          <div className="laser-beam laser-beam-d" />
          <div className="laser-column laser-column-a" />
          <div className="laser-column laser-column-b" />
        </div>
        <div className="app-shell">{children}</div>
      </body>
    </html>
  );
}
