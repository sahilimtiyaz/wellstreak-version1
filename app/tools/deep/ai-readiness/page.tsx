import type { Metadata } from "next";
import { AiReadinessClient } from "@/app/tools/deep/ai-readiness/ai-readiness-client";

export const metadata: Metadata = {
  title: "AI Readiness Diagnostic | Well Streak AI Tools",
  description:
    "Structured AI readiness assessment with priority scoring and recommended AI employee roles.",
  alternates: {
    canonical: "/tools/deep/ai-readiness",
  },
  openGraph: {
    title: "AI Readiness Diagnostic",
    description: "Evaluate AI priority score and identify the right first AI roles for your business.",
    url: "https://wellstreakai.com/tools/deep/ai-readiness",
    type: "website",
  },
  keywords: ["AI readiness assessment", "AI employee roles", "AI operations diagnostic"],
};

export default function AiReadinessPage() {
  return <AiReadinessClient />;
}

