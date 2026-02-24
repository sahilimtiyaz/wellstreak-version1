import type { Metadata } from "next";
import { RevenueLeakageMiniClient } from "@/app/tools/fast/revenue-leakage-mini/revenue-leakage-mini-client";

export const metadata: Metadata = {
  title: "Revenue Leakage Mini Calculator | Well Streak AI Tools",
  description:
    "Free AI revenue leakage calculator to estimate monthly and annual conversion opportunity in seconds.",
  alternates: {
    canonical: "/tools/fast/revenue-leakage-mini",
  },
  openGraph: {
    title: "Revenue Leakage Mini Calculator",
    description: "Quickly calculate conversion-linked revenue gap and annual upside impact.",
    url: "https://wellstreakai.com/tools/fast/revenue-leakage-mini",
    type: "website",
  },
  keywords: ["AI revenue calculator", "revenue leakage calculator", "conversion opportunity tool"],
};

export default function RevenueLeakageMiniPage() {
  return <RevenueLeakageMiniClient />;
}

