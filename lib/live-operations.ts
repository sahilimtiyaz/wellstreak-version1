import { supabaseServer } from "@/lib/supabase-server";
import type { IntegrationPlatform } from "@/lib/types";
import type { WorkforceAnalysis, WorkforceRole } from "@/lib/workforce-os";

type LiveOperationsInput = {
  companyId: string;
  userId?: string;
  agentId: string | null;
  role: WorkforceRole;
  platform: IntegrationPlatform;
  customerIdentifier: string;
  userMessage: string;
  aiResponse: string;
  analysis: WorkforceAnalysis;
  leadProfile?: Record<string, unknown> | null;
  candidateProfile?: Record<string, unknown> | null;
};

function isTrainingThread(customerIdentifier: string) {
  return customerIdentifier.startsWith("coach:") || customerIdentifier.startsWith("test:");
}

function normalize(value: string) {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function extractEmail(text: string) {
  const match = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return match?.[0] ?? null;
}

function extractPhone(text: string) {
  const match = text.match(/(?:\+?\d{1,3}[\s-]?)?(?:\d[\s-]?){9,14}\d/);
  return match?.[0]?.replace(/\s+/g, "") ?? null;
}

function hasMeetingIntent(message: string, role: WorkforceRole) {
  if (role !== "sales" && role !== "support") {
    return false;
  }
  const normalized = normalize(message);
  return (
    normalized.includes("book") ||
    normalized.includes("meeting") ||
    normalized.includes("schedule") ||
    normalized.includes("demo call") ||
    normalized.includes("call me")
  );
}

function timeoutFetch(url: string, payload: Record<string, unknown>, timeoutMs = 6_000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    signal: controller.signal,
  }).finally(() => {
    clearTimeout(timeout);
  });
}

export function buildMeetingCta(params: { userMessage: string; role: WorkforceRole }) {
  const bookingUrl = process.env.CALENDAR_BOOKING_PUBLIC_URL;
  if (!bookingUrl || !hasMeetingIntent(params.userMessage, params.role)) {
    return "";
  }
  return `You can book a call instantly here: ${bookingUrl}`;
}

export async function runLiveOperationalActions(input: LiveOperationsInput) {
  if (isTrainingThread(input.customerIdentifier)) {
    return;
  }

  const contactEmail = extractEmail(`${input.userMessage}\n${JSON.stringify(input.leadProfile ?? {})}`);
  const contactPhone = extractPhone(`${input.userMessage}\n${JSON.stringify(input.leadProfile ?? {})}`);
  const meetingRequested = hasMeetingIntent(input.userMessage, input.role);

  const liveSignalPayload = {
    customerIdentifier: input.customerIdentifier,
    platform: input.platform,
    role: input.role,
    meetingRequested,
    contactEmail,
    contactPhone,
    leadProfile: input.leadProfile ?? null,
    candidateProfile: input.candidateProfile ?? null,
    riskLevel: input.analysis.riskLevel,
    complexity: input.analysis.complexity,
    salesScore: input.analysis.sales?.totalScore ?? null,
    supportCategory: input.analysis.support?.category ?? null,
    timestamp: new Date().toISOString(),
  };

  await supabaseServer.from("audit_logs").insert({
    company_id: input.companyId,
    user_id: input.userId ?? null,
    action: "live_customer_signal",
    resource: "conversations",
    details: liveSignalPayload,
  });

  const sheetsWebhookUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  const calendarWebhookUrl = process.env.CALENDAR_BOOKING_WEBHOOK_URL;

  const tasks: Array<Promise<unknown>> = [];

  if (sheetsWebhookUrl && (input.leadProfile || input.candidateProfile || contactEmail || contactPhone)) {
    tasks.push(
      timeoutFetch(sheetsWebhookUrl, {
        event: "wellstreak_lead_sync",
        companyId: input.companyId,
        ...liveSignalPayload,
        aiResponse: input.aiResponse,
      }),
    );
  }

  if (calendarWebhookUrl && meetingRequested) {
    tasks.push(
      timeoutFetch(calendarWebhookUrl, {
        event: "wellstreak_meeting_request",
        companyId: input.companyId,
        agentId: input.agentId,
        customerIdentifier: input.customerIdentifier,
        role: input.role,
        platform: input.platform,
        message: input.userMessage,
        contactEmail,
        contactPhone,
        leadProfile: input.leadProfile ?? null,
        requestedAt: new Date().toISOString(),
      }),
    );
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

export function isLiveAnalyticsThread(customerIdentifier: string) {
  return !isTrainingThread(customerIdentifier);
}

