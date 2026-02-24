import type { Metadata } from "next";
import { FreeAiOperationsChecklistClient } from "@/app/free-ai-operations-checklist/free-ai-operations-checklist-client";

export const metadata: Metadata = {
  title: "Free AI Operations Efficiency Checklist | Well Streak AI",
  description:
    "Get the free AI Operations Efficiency Checklist and continue to the 60-second AI Revenue Leakage Audit.",
  alternates: {
    canonical: "/free-ai-operations-checklist",
  },
};

export default function FreeAiOperationsChecklistPage() {
  return <FreeAiOperationsChecklistClient />;
}

