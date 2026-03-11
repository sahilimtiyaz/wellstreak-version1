"use client";

import { reportClientLog } from "@/lib/logger";

type PublicSeoEvent =
  | "seo_tool_preview_viewed"
  | "seo_tool_email_unlocked"
  | "seo_tool_cta_clicked"
  | "ai_employee_demo_message";

export async function trackPublicSeoEvent(
  event: PublicSeoEvent,
  metadata?: Record<string, unknown>,
) {
  await reportClientLog({
    level: "info",
    area: "public_seo_growth",
    message: event,
    metadata,
  });
}
