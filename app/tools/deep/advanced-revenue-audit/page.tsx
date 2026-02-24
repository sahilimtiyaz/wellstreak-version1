import type { Metadata } from "next";
import { AdvancedRevenueAuditClient } from "@/app/tools/deep/advanced-revenue-audit/advanced-revenue-audit-client";

export const metadata: Metadata = {
  title: "Advanced Revenue Leakage Audit | Well Streak AI Tools",
  description:
    "Deep multi-step AI operations audit for revenue leakage, team inefficiency, retention risk, and operational scoring.",
  alternates: {
    canonical: "/tools/deep/advanced-revenue-audit",
  },
  openGraph: {
    title: "Advanced Revenue Leakage Audit",
    description: "Professional multi-step revenue leakage audit with monthly, annual, and risk scoring outputs.",
    url: "https://wellstreakai.com/tools/deep/advanced-revenue-audit",
    type: "website",
  },
  keywords: ["AI operations audit", "advanced revenue leakage audit", "AI revenue calculator"],
};

export default function AdvancedRevenueAuditPage() {
  return <AdvancedRevenueAuditClient />;
}

