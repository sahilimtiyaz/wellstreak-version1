import type { Metadata } from "next";
import { PublicPageShell } from "@/app/components/public-page-shell";
import { AiEmployeeDemoClient } from "@/app/ai-employee-demo/AiEmployeeDemoClient";

export const metadata: Metadata = {
  title: "AI Employee Demo | Well Streak AI",
  description:
    "Talk to a simulated AI sales agent, support employee, and HR employee to see how Well Streak AI handles real business conversations.",
  alternates: {
    canonical: "https://wellstreakai.com/ai-employee-demo",
  },
  openGraph: {
    title: "AI Employee Demo | Well Streak AI",
    description:
      "Interactive public demo for sales, support, and HR AI employee conversations.",
    url: "https://wellstreakai.com/ai-employee-demo",
    type: "website",
  },
};

export default function AiEmployeeDemoPage() {
  return (
    <PublicPageShell
      title="Interactive AI Employee Demo"
      subtitle="Test simulated sales, support, and HR conversations on a public page designed for organic traffic and product education."
      kicker="PUBLIC INTERACTIVE DEMO"
    >
      <AiEmployeeDemoClient />
    </PublicPageShell>
  );
}
