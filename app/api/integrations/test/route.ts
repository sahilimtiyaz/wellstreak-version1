import crypto from "node:crypto";
import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { encryptSecret, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import { enforceTrialIntegrationActivation } from "@/lib/trial-limits";

type TestPayload = {
  platform: "facebook" | "instagram" | "whatsapp" | "webchat" | "telegram";
  token?: string;
  phoneNumberId?: string;
  businessAccountId?: string;
};

async function verifyGraphToken(token: string) {
  const response = await fetch(`https://graph.facebook.com/v20.0/me?access_token=${encodeURIComponent(token)}`);
  if (!response.ok) {
    const text = await response.text();
    return { ok: false, details: text };
  }
  const data = (await response.json()) as Record<string, unknown>;
  return {
    ok: true,
    details: JSON.stringify(data),
  };
}

async function verifyWhatsAppToken(token: string, phoneNumberId?: string) {
  if (!phoneNumberId) {
    return { ok: false, details: "phoneNumberId is required." };
  }
  const response = await fetch(`https://graph.facebook.com/v20.0/${phoneNumberId}?access_token=${encodeURIComponent(token)}`);
  if (!response.ok) {
    const text = await response.text();
    return { ok: false, details: text };
  }
  const data = (await response.json()) as Record<string, unknown>;
  return {
    ok: true,
    details: JSON.stringify(data),
  };
}

async function verifyTelegramToken(token: string) {
  const response = await fetch(`https://api.telegram.org/bot${token}/getMe`);
  if (!response.ok) {
    const text = await response.text();
    return { ok: false, details: text };
  }
  const payload = (await response.json()) as {
    ok?: boolean;
    description?: string;
    result?: {
      id?: number;
      username?: string;
      first_name?: string;
    };
  };
  if (!payload.ok) {
    return { ok: false, details: payload.description ?? "Invalid Telegram bot token." };
  }
  return {
    ok: true,
    details: "Telegram bot connected.",
    bot: payload.result ?? null,
  };
}

async function configureTelegramWebhook(params: {
  token: string;
  webhookUrl: string;
  webhookSecret: string;
}) {
  const response = await fetch(`https://api.telegram.org/bot${params.token}/setWebhook`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      url: params.webhookUrl,
      secret_token: params.webhookSecret,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    return { ok: false, details: text };
  }

  const payload = (await response.json()) as {
    ok?: boolean;
    description?: string;
  };

  if (!payload.ok) {
    return {
      ok: false,
      details: payload.description ?? "Failed to configure Telegram webhook.",
    };
  }

  return {
    ok: true,
    details: payload.description ?? "Telegram webhook configured.",
  };
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
    requireActiveSubscription: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const body = (await request.json()) as TestPayload;
  if (!body.platform) {
    return fail("platform is required.", 400);
  }

  const trialLimit = await enforceTrialIntegrationActivation({
    companyId: scope.companyId,
    platform: body.platform,
    shouldActivate: true,
  });
  if (!trialLimit.ok) {
    return fail(trialLimit.message ?? "Trial integration limit reached.", trialLimit.status ?? 403);
  }

  let result = { ok: true, details: "Connection validated." };
  let integrationMetadata: Record<string, unknown> | undefined;
  if (body.platform === "facebook" || body.platform === "instagram") {
    if (!body.token) {
      return fail("OAuth token is required.", 400);
    }
    result = await verifyGraphToken(body.token);
  } else if (body.platform === "whatsapp") {
    if (!body.token) {
      return fail("Cloud API token is required.", 400);
    }
    result = await verifyWhatsAppToken(body.token, body.phoneNumberId);
  } else if (body.platform === "telegram") {
    if (!body.token) {
      return fail("Telegram bot token is required.", 400);
    }
    const telegramVerification = await verifyTelegramToken(body.token);
    if (!telegramVerification.ok) {
      return fail("Integration test failed.", 400, telegramVerification.details);
    }

    const webhookSecret = crypto.randomBytes(24).toString("hex");
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;
    const webhookUrl = new URL(`/api/telegram/webhook/${scope.companyId}`, appUrl).toString();
    const webhookResult = await configureTelegramWebhook({
      token: body.token,
      webhookUrl,
      webhookSecret,
    });

    if (!webhookResult.ok) {
      return fail("Integration test failed.", 400, webhookResult.details);
    }

    result = {
      ok: true,
      details: `${telegramVerification.details} ${webhookResult.details}`.trim(),
    };
    integrationMetadata = {
      source: "telegram_bot_api",
      connected_at: new Date().toISOString(),
      webhook_url: webhookUrl,
      webhook_secret: encryptSecret(webhookSecret),
      bot_id: telegramVerification.bot?.id ?? null,
      bot_username: telegramVerification.bot?.username ?? null,
      bot_name: telegramVerification.bot?.first_name ?? null,
    };
  }

  if (!result.ok) {
    return fail("Integration test failed.", 400, result.details);
  }

  const upsertPayload: Record<string, unknown> = {
    company_id: scope.companyId,
    platform: body.platform,
    access_token: body.token ? encryptSecret(body.token) : null,
    is_active: true,
  };
  if (integrationMetadata) {
    upsertPayload.metadata = integrationMetadata;
  }

  const { error: upsertError } = await supabaseServer
    .from("integrations")
    .upsert(upsertPayload, { onConflict: "company_id,platform" });

  if (upsertError) {
    return fail("Integration verified but failed to store connection.", 500, upsertError.message);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "integration_test_passed",
    resource: "integrations",
    details: {
      platform: body.platform,
      phoneNumberId: body.phoneNumberId ?? null,
      businessAccountId: body.businessAccountId ?? null,
    },
  });

  return ok({
    connected: true,
    platform: body.platform,
    details: result.details,
  });
}
