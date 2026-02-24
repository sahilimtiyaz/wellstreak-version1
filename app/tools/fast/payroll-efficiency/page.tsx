import type { Metadata } from "next";
import { PayrollEfficiencyClient } from "@/app/tools/fast/payroll-efficiency/payroll-efficiency-client";

export const metadata: Metadata = {
  title: "Payroll Burn Estimator | Well Streak AI Tools",
  description:
    "Estimate sales payroll burden, revenue-to-salary efficiency ratio, and team productivity health.",
  alternates: {
    canonical: "/tools/fast/payroll-efficiency",
  },
  openGraph: {
    title: "Payroll Burn Estimator",
    description: "Quantify payroll efficiency and identify sales team cost pressure.",
    url: "https://wellstreakai.com/tools/fast/payroll-efficiency",
    type: "website",
  },
  keywords: ["payroll burn estimator", "sales efficiency calculator", "revenue to salary ratio"],
};

export default function PayrollEfficiencyPage() {
  return <PayrollEfficiencyClient />;
}

