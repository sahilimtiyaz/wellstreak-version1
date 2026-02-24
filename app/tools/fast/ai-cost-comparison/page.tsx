import type { Metadata } from "next";
import { AiCostComparisonClient } from "@/app/tools/fast/ai-cost-comparison/ai-cost-comparison-client";

export const metadata: Metadata = {
  title: "AI vs Human Cost Snapshot | Well Streak AI Tools",
  description:
    "Compare current team salary load with estimated automation coverage and cost optimization potential.",
  alternates: {
    canonical: "/tools/fast/ai-cost-comparison",
  },
  openGraph: {
    title: "AI vs Human Cost Snapshot",
    description: "Fast cost optimization estimate for partial automation scenarios.",
    url: "https://wellstreakai.com/tools/fast/ai-cost-comparison",
    type: "website",
  },
  keywords: ["AI vs human cost", "automation savings calculator", "AI operations cost tool"],
};

export default function AiCostComparisonPage() {
  return <AiCostComparisonClient />;
}

