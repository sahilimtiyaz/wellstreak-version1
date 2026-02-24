import type { Metadata } from "next";
import { ResponseImpactClient } from "@/app/tools/fast/response-impact/response-impact-client";

export const metadata: Metadata = {
  title: "Response Time Revenue Impact | Well Streak AI Tools",
  description:
    "Estimate revenue loss from delayed response times and upside from faster response performance.",
  alternates: {
    canonical: "/tools/fast/response-impact",
  },
  openGraph: {
    title: "Response Time Revenue Impact",
    description: "Model the direct revenue impact of response speed on inbound conversion.",
    url: "https://wellstreakai.com/tools/fast/response-impact",
    type: "website",
  },
  keywords: ["response time revenue impact", "lead response calculator", "AI operations audit"],
};

export default function ResponseImpactPage() {
  return <ResponseImpactClient />;
}

