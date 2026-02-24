import type { Metadata } from "next";
import { SalesEfficiencyClient } from "@/app/tools/deep/sales-efficiency/sales-efficiency-client";

export const metadata: Metadata = {
  title: "Sales Efficiency Index | Well Streak AI Tools",
  description:
    "MBA-level sales efficiency calculator with revenue per employee, CAC payback, and risk indicator.",
  alternates: {
    canonical: "/tools/deep/sales-efficiency",
  },
  openGraph: {
    title: "Sales Efficiency Index",
    description: "Assess CAC payback, efficiency ratio, and operational sales risk with structured scoring.",
    url: "https://wellstreakai.com/tools/deep/sales-efficiency",
    type: "website",
  },
  keywords: ["sales efficiency calculator", "CAC payback calculator", "AI sales operations tool"],
};

export default function SalesEfficiencyPage() {
  return <SalesEfficiencyClient />;
}

