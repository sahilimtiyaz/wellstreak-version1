import crypto from "node:crypto";
import { fail, ok } from "@/lib/api";
import { checkRateLimit, decryptSecret } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { EmployeeRole, IntegrationPlatform } from "@/lib/types";

const META_GRAPH_VERSION = process.env.META_GRAPH_VERSION ?? "v21.0";

type MetaIntegrationRow = {
  id: string;
  user_id: string;
  waba_id: string | null;
  phone_number_id: string | null;
  facebook_page_id: string | null;
  instagram_business_id: string | null;
  access_token: string | null;
};

type ParsedInboundEvent = {
  eventId: string;
  platformHint: IntegrationPlatform;
  message: string;
  customerIdentifier: string;
  wabaId: string | null;
  pageId: string | null;
  phoneNumberId: string | null;
  timestamp: string | null;
};

declare global {
  // eslint-disable-next-line no-var
  var __wellstreakMetaEventCache__: Map<string, number> | undefined;
}

function getMetaEventCache() {
  if (!global.__wellstreakMetaEventCache__) {
    global.__wellstreakMetaEventCache__ = new Map<string, number>();
  }
  return global.__wellstreakMetaEventCache__;
}

function verifyMetaSignature(rawBody: string, signatureHeader: string | null) {
  const appSecret = process.env.META_APP_SECRET ?? process.env.FACEBOOK_APP_SECRET;
  if (!appSecret || !signatureHeader) {
    return false;
  }

  const expected = `sha256=${crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex")}`;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
  } catch {
    return false;
  }
}

async function markEventOnce(eventId: string) {
  if (!eventId) {
    return true;
  }

  const cache = getMetaEventCache();
  const now = Date.now();
  const existing = cache.get(eventId);
  if (existing && existing > now) {
    return false;
  }

  const insert = await supabaseServer.from("meta_webhook_events").insert({
    event_id: eventId,
    processed_at: new Date().toISOString(),
  });

  if (!insert.error) {
    cache.set(eventId, now + 24 * 60 * 60 * 1000);
    return true;
  }

  if (insert.error.code === "23505") {
    cache.set(eventId, now + 24 * 60 * 60 * 1000);
    return false;
  }

  if (insert.error.message?.toLowerCase().includes("relation") && insert.error.message.includes("does not exist")) {
    cache.set(eventId, now + 24 * 60 * 60 * 1000);
    return true;
  }

  cache.set(eventId, now + 60 * 60 * 1000);
  return true;
}

async function findMetaIntegrationIdentity(params: {
  phoneNumberId?: string | null;
  wabaId?: string | null;
  pageId?: string | null;
}): Promise<MetaIntegrationRow | null> {
  if (params.phoneNumberId) {
    const phoneRow = await supabaseServer
      .from("meta_integrations")
      .select("id,user_id,waba_id,phone_number_id,facebook_page_id,instagram_business_id,access_token")
      .eq("phone_number_id", params.phoneNumberId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (phoneRow.data) {
      return phoneRow.data as MetaIntegrationRow;
    }
  }

  if (params.wabaId) {
    const wabaRow = await supabaseServer
      .from("meta_integrations")
      .select("id,user_id,waba_id,phone_number_id,facebook_page_id,instagram_business_id,access_token")
      .eq("waba_id", params.wabaId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (wabaRow.data) {
      return wabaRow.data as MetaIntegrationRow;
    }
  }

  if (params.pageId) {
    const fbRow = await supabaseServer
      .from("meta_integrations")
      .select("id,user_id,waba_id,phone_number_id,facebook_page_id,instagram_business_id,access_token")
      .eq("facebook_page_id", params.pageId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (fbRow.data) {
      return fbRow.data as MetaIntegrationRow;
    }

    const igRow = await supabaseServer
      .from("meta_integrations")
      .select("id,user_id,waba_id,phone_number_id,facebook_page_id,instagram_business_id,access_token")
      .eq("instagram_business_id", params.pageId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (igRow.data) {
      return igRow.data as MetaIntegrationRow;
    }
  }

  return null;
}

async function resolveCompanyIdForUser(userId: string): Promise<string | null> {
  const { data } = await supabaseServer
    .from("users")
    .select("company_id")
    .eq("id", userId)
    .limit(1)
    .maybeSingle();
  return (data?.company_id as string | null) ?? null;
}

async function resolveRoleForPlatform(companyId: string, platform: IntegrationPlatform): Promise<EmployeeRole> {
  const channels = await supabaseServer
    .from("agent_channels")
    .select("agent_id")
    .eq("company_id", companyId)
    .eq("platform", platform)
    .eq("is_active", true)
    .limit(10);

  const agentIds = (channels.data ?? [])
    .map((row) => row.agent_id as string | null)
    .filter((value): value is string => Boolean(value));

  if (agentIds.length > 0) {
    const agents = await supabaseServer
      .from("ai_agents")
      .select("role_key")
      .in("id", agentIds)
      .eq("company_id", companyId)
      .eq("is_active", true)
      .eq("status", "online")
      .limit(1)
      .maybeSingle();
    const roleKey = agents.data?.role_key;
    if (roleKey === "sales" || roleKey === "support" || roleKey === "hr") {
      return roleKey;
    }
  }

  return "support";
}

function extractWhatsappText(message: Record<string, unknown>) {
  const textNode = (message.text as Record<string, unknown>) ?? {};
  if (typeof textNode.body === "string" && textNode.body.trim()) {
    return textNode.body.trim();
  }
  const buttonNode = (message.button as Record<string, unknown>) ?? {};
  if (typeof buttonNode.text === "string" && buttonNode.text.trim()) {
    return buttonNode.text.trim();
  }
  const interactive = (message.interactive as Record<string, unknown>) ?? {};
  const interactiveType = typeof interactive.type === "string" ? interactive.type : "";
  if (interactiveType === "button_reply") {
    const reply = (interactive.button_reply as Record<string, unknown>) ?? {};
    if (typeof reply.title === "string" && reply.title.trim()) {
      return reply.title.trim();
    }
  }
  if (interactiveType === "list_reply") {
    const reply = (interactive.list_reply as Record<string, unknown>) ?? {};
    if (typeof reply.title === "string" && reply.title.trim()) {
      return reply.title.trim();
    }
  }
  return "";
}

function parseInboundEvents(payload: Record<string, unknown>): ParsedInboundEvent[] {
  const entries = Array.isArray(payload.entry) ? payload.entry : [];
  const events: ParsedInboundEvent[] = [];
  const objectType = typeof payload.object === "string" ? payload.object : "";

  for (const entryRaw of entries) {
    const entry = entryRaw as Record<string, unknown>;
    const entryId = typeof entry.id === "string" ? entry.id : null;

    if (objectType === "whatsapp_business_account") {
      const changes = Array.isArray(entry.changes) ? entry.changes : [];
      for (const changeRaw of changes) {
        const change = changeRaw as Record<string, unknown>;
        const value = (change.value as Record<string, unknown>) ?? {};
        const metadata = (value.metadata as Record<string, unknown>) ?? {};
        const phoneNumberId =
          typeof metadata.phone_number_id === "string" ? metadata.phone_number_id : null;
        const messages = Array.isArray(value.messages) ? value.messages : [];

        for (const messageRaw of messages) {
          const message = messageRaw as Record<string, unknown>;
          const from = typeof message.from === "string" ? message.from : "";
          const eventId = typeof message.id === "string" ? message.id : "";
          const text = extractWhatsappText(message);
          if (!from || !text || !eventId) {
            continue;
          }
          events.push({
            eventId,
            platformHint: "whatsapp",
            message: text,
            customerIdentifier: from,
            wabaId: entryId,
            pageId: null,
            phoneNumberId,
            timestamp: typeof message.timestamp === "string" ? message.timestamp : null,
          });
        }
      }
      continue;
    }

    const messaging = Array.isArray(entry.messaging) ? entry.messaging : [];
    for (const messagingRaw of messaging) {
      const msg = messagingRaw as Record<string, unknown>;
      const sender = (msg.sender as Record<string, unknown>) ?? {};
      const messageNode = (msg.message as Record<string, unknown>) ?? {};
      if (messageNode.is_echo === true) {
        continue;
      }
      const senderId = typeof sender.id === "string" ? sender.id : "";
      const eventId =
        (typeof messageNode.mid === "string" && messageNode.mid) ||
        (typeof messageNode.id === "string" && messageNode.id) ||
        "";
      const text = typeof messageNode.text === "string" ? messageNode.text.trim() : "";
      if (!senderId || !text || !eventId) {
        continue;
      }

      events.push({
        eventId,
        platformHint: "facebook",
        message: text,
        customerIdentifier: senderId,
        wabaId: null,
        pageId: entryId,
        phoneNumberId: null,
        timestamp: typeof msg.timestamp === "string" ? msg.timestamp : null,
      });
    }
  }

  return events;
}

async function generateAiReply(params: {
  companyId: string;
  userId: string;
  platform: IntegrationPlatform;
  message: string;
  customerIdentifier: string;
}) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://wellstreakai.com";
  const role = await resolveRoleForPlatform(params.companyId, params.platform);

  const response = await fetch(`${appUrl}/api/ai/message`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-company-id": params.companyId,
      "x-user-id": params.userId,
    },
    body: JSON.stringify({
      platform: params.platform,
      employeeRole: role,
      customerIdentifier: params.customerIdentifier,
      message: params.message,
    }),
  });

  if (!response.ok) {
    const payload = await response.text().catch(() => "");
    throw new Error(`AI forwarding failed: ${payload || response.statusText}`);
  }

  const payload = (await response.json().catch(() => null)) as
    | { data?: { response?: string } }
    | null;
  return payload?.data?.response?.trim() || "Thanks for your message. Our AI employee will follow up shortly.";
}

async function postGraphMessage(params: {
  integration: MetaIntegrationRow;
  platform: IntegrationPlatform;
  customerIdentifier: string;
  aiReply: string;
  eventPhoneNumberId: string | null;
  eventPageId: string | null;
}) {
  const accessToken = decryptSecret(params.integration.access_token);
  if (!accessToken) {
    throw new Error("Missing access token for integration.");
  }

  if (params.platform === "whatsapp") {
    const phoneNumberId = params.eventPhoneNumberId ?? params.integration.phone_number_id;
    if (!phoneNumberId) {
      throw new Error("Missing phone_number_id for WhatsApp reply.");
    }

    const response = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: params.customerIdentifier,
        type: "text",
        text: {
          body: params.aiReply,
        },
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => "");
      throw new Error(`WhatsApp send failed: ${details || response.statusText}`);
    }

    return;
  }

  const targetId =
    params.platform === "instagram"
      ? params.integration.instagram_business_id ?? params.eventPageId
      : params.integration.facebook_page_id ?? params.eventPageId;

  if (!targetId) {
    throw new Error(`Missing target ID for ${params.platform} reply.`);
  }

  const response = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${targetId}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_type: "RESPONSE",
      recipient: {
        id: params.customerIdentifier,
      },
      message: {
        text: params.aiReply,
      },
    }),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => "");
    throw new Error(`${params.platform} send failed: ${details || response.statusText}`);
  }
}

async function postGraphMessageWithRetry(params: {
  integration: MetaIntegrationRow;
  platform: IntegrationPlatform;
  customerIdentifier: string;
  aiReply: string;
  eventPhoneNumberId: string | null;
  eventPageId: string | null;
}) {
  try {
    await postGraphMessage(params);
  } catch (error) {
    await postGraphMessage(params);
    return error;
  }
  return null;
}

async function markIntegrationActive(params: {
  integrationId: string;
  timestamp: string | null;
}) {
  await supabaseServer
    .from("meta_integrations")
    .update({
      status: "active",
      last_message_received_at: params.timestamp ?? new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", params.integrationId);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const verifyToken = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode !== "subscribe") {
    return fail("Invalid webhook mode.", 400);
  }

  const expectedToken = process.env.META_WEBHOOK_VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN;
  if (!expectedToken || verifyToken !== expectedToken) {
    return fail("Webhook verification token mismatch.", 403);
  }

  return new Response(challenge ?? "", {
    status: 200,
    headers: {
      "Content-Type": "text/plain",
    },
  });
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");
  if (!verifyMetaSignature(rawBody, signature)) {
    return fail("Invalid webhook signature.", 403);
  }

  const payload = (JSON.parse(rawBody) ?? {}) as Record<string, unknown>;
  const events = parseInboundEvents(payload);

  const outcomes = await Promise.allSettled(
    events.map(async (event) => {
      const canProcess = await markEventOnce(event.eventId);
      if (!canProcess) {
        return { skipped: true, reason: "duplicate_event" };
      }

      const identity = await findMetaIntegrationIdentity({
        phoneNumberId: event.phoneNumberId,
        wabaId: event.wabaId,
        pageId: event.pageId,
      });
      if (!identity?.user_id) {
        throw new Error("No mapped Meta integration found.");
      }

      const companyId = await resolveCompanyIdForUser(identity.user_id);
      if (!companyId) {
        throw new Error("Mapped user has no company.");
      }

      const limiter = checkRateLimit(`meta:webhook:${companyId}`, 5, 1_000);
      if (!limiter.allowed) {
        return { skipped: true, reason: "rate_limited" };
      }

      let platform: IntegrationPlatform = event.platformHint;
      if (event.pageId && identity.instagram_business_id && identity.instagram_business_id === event.pageId) {
        platform = "instagram";
      }

      const aiReply = await generateAiReply({
        companyId,
        userId: identity.user_id,
        platform,
        customerIdentifier: event.customerIdentifier,
        message: event.message,
      });

      await postGraphMessageWithRetry({
        integration: identity,
        platform,
        customerIdentifier: event.customerIdentifier,
        aiReply,
        eventPhoneNumberId: event.phoneNumberId,
        eventPageId: event.pageId,
      });

      await markIntegrationActive({
        integrationId: identity.id,
        timestamp: event.timestamp,
      });

      return { delivered: true };
    }),
  );

  const delivered = outcomes.filter((item) => item.status === "fulfilled").length;
  const failed = outcomes.length - delivered;

  return ok({
    received: true,
    events: events.length,
    delivered,
    failed,
  });
}
