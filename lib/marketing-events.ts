"use client";

import { reportClientLog } from "@/lib/logger";

type MarketingEventName =
  | "signup_modal_shown"
  | "signup_modal_clicked"
  | "signup_modal_closed"
  | "app_download_clicked";

export async function trackMarketingEvent(
  event: MarketingEventName,
  metadata?: Record<string, unknown>,
) {
  await reportClientLog({
    level: "info",
    area: "marketing_engagement",
    message: event,
    metadata,
  });
}
