import type { Metadata } from "next";
import { OperationalMaturityClient } from "@/app/tools/deep/operational-maturity/operational-maturity-client";

export const metadata: Metadata = {
  title: "Operational Maturity Assessment | Well Streak AI Tools",
  description:
    "Evaluate operational maturity across sales, follow-up, hiring, support, and analytics systems.",
  alternates: {
    canonical: "/tools/deep/operational-maturity",
  },
  openGraph: {
    title: "Operational Maturity Assessment",
    description: "Multi-step scoring model with maturity levels and radar-style visualization.",
    url: "https://wellstreakai.com/tools/deep/operational-maturity",
    type: "website",
  },
  keywords: ["operational maturity assessment", "AI readiness assessment", "operations diagnostic tool"],
};

export default function OperationalMaturityPage() {
  return <OperationalMaturityClient />;
}

