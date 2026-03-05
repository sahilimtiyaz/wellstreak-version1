import { fail, ok } from "@/lib/api";
import { decryptSecret } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { EmployeeRole } from "@/lib/types";

const COMPANY_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type TelegramUpdate = {
  update_id?: number;
  message?: TelegramMessage;
  edited_message?: TelegramMessage;
  channel_post?: TelegramMessage;
};

type TelegramMessage = {
  text?: string;
  chat?: {
    id?: number | string;
    type?: string;
  };
  from?: {
    id?: number | string;
    is_bot?: boolean;
  };
};

function toObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

function splitTelegramText(text: string, max = 3500) {
  if (text.length <= max) {
    return [text];
  }

  const parts: string[] = [];
  let remaining = text;
  while (remaining.length > max) {
    let cut = remaining.lastIndexOf("\n", max);
    if (cut < Math.floor(max * 0.5)) {
      cut = remaining.lastIndexOf(" ", max);
    }
    if (cut < 1) {
      cut = max;
    }
    parts.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  if (remaining) {
    parts.push(remaining);
  }
  return parts.filter((item) => item.length > 0);
}

async function resolveRoutingUserId(companyId: string) {
  const preferred = await supabaseServer
    .from("users")
    .select("id")
    .eq("company_id", companyId)
    .in("role", ["owner", "admin"])
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (preferred.data?.id) {
    return preferred.data.id as string;
  }

  const fallback = await supabaseServer
    .from("users")
    .select("id")
    .eq("company_id", companyId)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  return (fallback.data?.id as string | undefined) ?? null;
}

async function resolveTelegramRole(companyId: string): Promise<EmployeeRole> {
  const channels = await supabaseServer
    .from("agent_channels")
    .select("agent_id")
    .eq("company_id", companyId)
    .eq("platform", "telegram")
    .eq("is_active", true)
    .limit(10);

  const agentIds = (channels.data ?? [])
    .map((row) => row.agent_id as string | null)
    .filter((value): value is string => Boolean(value));

  if (agentIds.length > 0) {
    const agent = await supabaseServer
      .from("ai_agents")
      .select("role_key")
      .in("id", agentIds)
      .eq("company_id", companyId)
      .eq("is_active", true)
      .eq("status", "online")
      .limit(1)
      .maybeSingle();
    const roleKey = agent.data?.role_key;
    if (roleKey === "sales" || roleKey === "support" || roleKey === "hr") {
      return roleKey;
    }
  }

  return "support";
}

async function callAiMessage(params: {
  companyId: string;
  userId: string;
  role: EmployeeRole;
  message: string;
  customerIdentifier: string;
}) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://wellstreakai.com";
  const response = await fetch(`${appUrl}/api/ai/message`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-company-id": params.companyId,
      "x-user-id": params.userId,
    },
    body: JSON.stringify({
      platform: "telegram",
      employeeRole: params.role,
      customerIdentifier: params.customerIdentifier,
      message: params.message,
    }),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => "");
    throw new Error(`AI message route failed: ${details || response.statusText}`);
  }

  const payload = (await response.json().catch(() => null)) as
    | { data?: { response?: string } }
    | null;

  return payload?.data?.response?.trim() || "Thanks for your message. Our AI employee will follow up shortly.";
}

async function sendTelegramMessage(params: {
  token: string;
  chatId: string;
  text: string;
}) {
  const chunks = splitTelegramText(params.text);
  for (const chunk of chunks) {
    const response = await fetch(`https://api.telegram.org/bot${params.token}/sendMessage`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: params.chatId,
        text: chunk,
        disable_web_page_preview: true,
      }),
    });

    if (!response.ok) {
      const details = await response.text().catch(() => "");
      throw new Error(`Telegram sendMessage failed: ${details || response.statusText}`);
    }

    const payload = (await response.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
    if (!payload?.ok) {
      throw new Error(payload?.description ?? "Telegram sendMessage rejected.");
    }
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ companyId: string }> },
) {
  const { companyId } = await context.params;
  if (!COMPANY_ID_PATTERN.test(companyId)) {
    return fail("Invalid company identifier.", 400);
  }

  const integrationResult = await supabaseServer
    .from("integrations")
    .select("access_token, is_active, metadata")
    .eq("company_id", companyId)
    .eq("platform", "telegram")
    .limit(1)
    .maybeSingle();

  if (integrationResult.error || !integrationResult.data?.is_active) {
    return fail("Telegram integration is not active for this workspace.", 404, integrationResult.error?.message);
  }

  const integration = integrationResult.data;
  const metadata = toObject(integration.metadata);
  const expectedSecretEncrypted = typeof metadata.webhook_secret === "string" ? metadata.webhook_secret : "";
  const expectedSecret = expectedSecretEncrypted ? decryptSecret(expectedSecretEncrypted) : "";
  const headerSecret = request.headers.get("x-telegram-bot-api-secret-token") ?? "";

  if (expectedSecret && headerSecret !== expectedSecret) {
    return fail("Invalid Telegram webhook signature.", 403);
  }

  const botToken = decryptSecret(integration.access_token);
  if (!botToken) {
    return fail("Telegram token unavailable for this workspace.", 500);
  }

  const update = (await request.json().catch(() => ({}))) as TelegramUpdate;
  const incoming = update.message ?? update.edited_message ?? update.channel_post;
  const text = incoming?.text?.trim() ?? "";
  const chatId = incoming?.chat?.id;
  const senderIsBot = incoming?.from?.is_bot === true;

  if (!text || !chatId || senderIsBot) {
    return ok({ received: true, ignored: true });
  }

  const userId = await resolveRoutingUserId(companyId);
  if (!userId) {
    return fail("No workspace user found to route Telegram message.", 404);
  }

  const role = await resolveTelegramRole(companyId);
  const customerIdentifier = `telegram:${String(chatId)}`;

  try {
    const aiReply = await callAiMessage({
      companyId,
      userId,
      role,
      message: text,
      customerIdentifier,
    });

    await sendTelegramMessage({
      token: botToken,
      chatId: String(chatId),
      text: aiReply,
    });
  } catch (error) {
    await sendTelegramMessage({
      token: botToken,
      chatId: String(chatId),
      text: "I am temporarily unable to process this request. Please try again in a moment.",
    }).catch(() => undefined);
    return fail("Failed to process Telegram message.", 500, error instanceof Error ? error.message : String(error));
  }

  return ok({
    received: true,
    delivered: true,
    updateId: update.update_id ?? null,
  });
}
