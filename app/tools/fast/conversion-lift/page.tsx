import type { Metadata } from "next";
import { ConversionLiftClient } from "@/app/tools/fast/conversion-lift/conversion-lift-client";

export const metadata: Metadata = {
  title: "Conversion Lift Calculator | Well Streak AI Tools",
  description:
    "Calculate monthly and annual revenue growth impact from improved conversion performance.",
  alternates: {
    canonical: "/tools/fast/conversion-lift",
  },
  openGraph: {
    title: "Conversion Lift Calculator",
    description: "Measure revenue delta between current and improved conversion rates.",
    url: "https://wellstreakai.com/tools/fast/conversion-lift",
    type: "website",
  },
  keywords: ["AI conversion calculator", "sales conversion lift", "revenue growth impact"],
};

export default function ConversionLiftPage() {
  return <ConversionLiftClient />;
}

