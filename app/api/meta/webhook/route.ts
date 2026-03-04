import crypto from "node:crypto";
import { fail, ok } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";
import type { EmployeeRole, IntegrationPlatform } from "@/lib/types";

type MetaIntegrationRow = {
  user_id: string;
  waba_id: string | null;
  facebook_page_id: string | null;
  instagram_business_id: string | null;
};

type ParsedInboundEvent = {
  platform: IntegrationPlatform;
  message: string;
  customerIdentifier: string;
  wabaId: string | null;
  pageId: string | null;
};

function verifyMetaSignature(rawBody: string, signatureHeader: string | null) {
  const appSecret = process.env.FACEBOOK_APP_SECRET;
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

async function findMetaIntegrationIdentity(params: {
  wabaId?: string | null;
  pageId?: string | null;
}): Promise<MetaIntegrationRow | null> {
  if (params.wabaId) {
    const wabaRow = await supabaseServer
      .from("meta_integrations")
      .select("user_id,waba_id,facebook_page_id,instagram_business_id")
      .eq("waba_id", params.wabaId)
      .limit(1)
      .maybeSingle();
    if (wabaRow.data) {
      return wabaRow.data as MetaIntegrationRow;
    }
  }

  if (params.pageId) {
    const fbRow = await supabaseServer
      .from("meta_integrations")
      .select("user_id,waba_id,facebook_page_id,instagram_business_id")
      .eq("facebook_page_id", params.pageId)
      .limit(1)
      .maybeSingle();
    if (fbRow.data) {
      return fbRow.data as MetaIntegrationRow;
    }

    const igRow = await supabaseServer
      .from("meta_integrations")
      .select("user_id,waba_id,facebook_page_id,instagram_business_id")
      .eq("instagram_business_id", params.pageId)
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
        const messages = Array.isArray(value.messages) ? value.messages : [];
        for (const messageRaw of messages) {
          const message = messageRaw as Record<string, unknown>;
          const from = typeof message.from === "string" ? message.from : "";
          const textNode = (message.text as Record<string, unknown>) ?? {};
          const text = typeof textNode.body === "string" ? textNode.body.trim() : "";
          if (!from || !text) {
            continue;
          }
          events.push({
            platform: "whatsapp",
            message: text,
            customerIdentifier: from,
            wabaId: entryId,
            pageId: null,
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
      const senderId = typeof sender.id === "string" ? sender.id : "";
      const text = typeof messageNode.text === "string" ? messageNode.text.trim() : "";
      if (!senderId || !text) {
        continue;
      }

      events.push({
        platform: "facebook",
        message: text,
        customerIdentifier: senderId,
        wabaId: null,
        pageId: entryId,
      });
    }
  }

  return events;
}

async function forwardEventToAi(params: {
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
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const verifyToken = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode !== "subscribe") {
    return fail("Invalid webhook mode.", 400);
  }

  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN || process.env.META_WEBHOOK_VERIFY_TOKEN;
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
      const identity = await findMetaIntegrationIdentity({
        wabaId: event.wabaId,
        pageId: event.pageId,
      });

      if (!identity?.user_id) {
        throw new Error("No mapped meta integration found.");
      }

      const companyId = await resolveCompanyIdForUser(identity.user_id);
      if (!companyId) {
        throw new Error("Mapped user has no company.");
      }

      let platform = event.platform;
      if (event.pageId && identity.instagram_business_id && identity.instagram_business_id === event.pageId) {
        platform = "instagram";
      }

      await forwardEventToAi({
        companyId,
        userId: identity.user_id,
        platform,
        customerIdentifier: event.customerIdentifier,
        message: event.message,
      });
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

