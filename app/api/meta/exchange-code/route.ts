import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { encryptSecret, isSameOriginRequest } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { IntegrationPlatform } from "@/lib/types";
import { enforceTrialIntegrationActivation } from "@/lib/trial-limits";

type ExchangePayload = {
  code?: string;
};

type GraphListResponse<T> = {
  data?: T[];
};

type BusinessRecord = {
  id?: string;
  name?: string;
};

type PageRecord = {
  id?: string;
  name?: string;
  connected_instagram_account?: {
    id?: string;
  };
};

type WabaRecord = {
  id?: string;
  name?: string;
};

async function graphGet<T extends Record<string, unknown>>(
  path: string,
  accessToken: string,
  query: Record<string, string> = {},
) {
  const url = new URL(`https://graph.facebook.com/v19.0/${path.replace(/^\//, "")}`);
  Object.entries(query).forEach(([key, value]) => {
    if (value) {
      url.searchParams.set(key, value);
    }
  });
  url.searchParams.set("access_token", accessToken);

  const response = await fetch(url.toString());
  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Graph API GET failed for ${path}: ${details}`);
  }
  return (await response.json()) as T;
}

async function graphPost(
  path: string,
  accessToken: string,
  body: Record<string, string> = {},
) {
  const response = await fetch(`https://graph.facebook.com/v19.0/${path.replace(/^\//, "")}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Bearer ${accessToken}`,
    },
    body: new URLSearchParams(body),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Graph API POST failed for ${path}: ${details}`);
  }
  return response.json().catch(() => ({}));
}

async function upsertIntegration(params: {
  companyId: string;
  platform: IntegrationPlatform;
  accessToken: string;
  metadata: Record<string, unknown>;
}) {
  const trialLimit = await enforceTrialIntegrationActivation({
    companyId: params.companyId,
    platform: params.platform,
    shouldActivate: true,
  });

  if (!trialLimit.ok) {
    throw new Error(trialLimit.message ?? "Trial integration limit reached.");
  }

  const { error } = await supabaseServer.from("integrations").upsert(
    {
      company_id: params.companyId,
      platform: params.platform,
      access_token: encryptSecret(params.accessToken),
      is_active: true,
      metadata: {
        ...(params.metadata ?? {}),
        source: "meta_embedded_signup",
        connected_at: new Date().toISOString(),
      },
    },
    { onConflict: "company_id,platform" },
  );

  if (error) {
    throw new Error(`Failed to store ${params.platform} integration: ${error.message}`);
  }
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
  if (!scope.userId) {
    return fail("Missing user scope for Meta integration.", 401);
  }

  const body = (await request.json().catch(() => ({}))) as ExchangePayload;
  const code = body.code?.trim();
  if (!code) {
    return fail("code is required.", 400);
  }

  const appId = process.env.FACEBOOK_APP_ID ?? process.env.META_APP_ID;
  const appSecret = process.env.FACEBOOK_APP_SECRET ?? process.env.META_APP_SECRET;
  const redirectUri =
    process.env.META_REDIRECT_URI ??
    `${process.env.NEXT_PUBLIC_APP_URL ?? "https://wellstreakai.com"}/dashboard/integrations`;

  if (!appId || !appSecret) {
    return fail("Missing Meta app credentials.", 500);
  }

  try {
    const tokenUrl = new URL("https://graph.facebook.com/v19.0/oauth/access_token");
    tokenUrl.searchParams.set("client_id", appId);
    tokenUrl.searchParams.set("client_secret", appSecret);
    tokenUrl.searchParams.set("redirect_uri", redirectUri);
    tokenUrl.searchParams.set("code", code);

    const tokenResponse = await fetch(tokenUrl.toString());
    if (!tokenResponse.ok) {
      const details = await tokenResponse.text();
      return fail("Token exchange failed.", 400, details);
    }

    const tokenPayload = (await tokenResponse.json()) as {
      access_token?: string;
      token_type?: string;
      expires_in?: number;
    };

    const accessToken = tokenPayload.access_token ?? "";
    if (!accessToken) {
      return fail("Token exchange returned no access token.", 400);
    }

    const me = await graphGet<{ id?: string; name?: string }>("me", accessToken, {
      fields: "id,name",
    });
    const accounts = await graphGet<GraphListResponse<PageRecord>>("me/accounts", accessToken, {
      fields: "id,name,connected_instagram_account{id}",
      limit: "25",
    });
    const businesses = await graphGet<GraphListResponse<BusinessRecord>>("me/businesses", accessToken, {
      fields: "id,name",
      limit: "25",
    });

    const firstBusiness = (businesses.data ?? []).find((item) => item?.id)?.id ?? null;
    const firstPage = (accounts.data ?? []).find((item) => item?.id) ?? null;
    const facebookPageId = firstPage?.id ?? null;
    const instagramBusinessId = firstPage?.connected_instagram_account?.id ?? null;

    let wabaId: string | null = null;
    if (firstBusiness) {
      const wabas = await graphGet<GraphListResponse<WabaRecord>>(
        `${firstBusiness}/owned_whatsapp_business_accounts`,
        accessToken,
        { fields: "id,name", limit: "25" },
      );
      wabaId = (wabas.data ?? []).find((item) => item?.id)?.id ?? null;
    }

    let webhookSubscribed = false;
    let webhookSubscriptionError: string | null = null;
    if (wabaId) {
      try {
        await graphPost(`${wabaId}/subscribed_apps`, accessToken, {
          subscribed_fields: "messages,message_template_status_update,message_deliveries",
        });
        webhookSubscribed = true;
      } catch (error) {
        webhookSubscriptionError = error instanceof Error ? error.message : String(error);
      }
    }

    const tokenExpiresAt =
      typeof tokenPayload.expires_in === "number" && tokenPayload.expires_in > 0
        ? new Date(Date.now() + tokenPayload.expires_in * 1000).toISOString()
        : null;

    const { error: metaUpsertError } = await supabaseServer.from("meta_integrations").upsert(
      {
        user_id: scope.userId,
        business_id: firstBusiness,
        waba_id: wabaId,
        facebook_page_id: facebookPageId,
        instagram_business_id: instagramBusinessId,
        access_token: encryptSecret(accessToken),
        token_expires_at: tokenExpiresAt,
        metadata: {
          source: "embedded_signup",
          me_id: me.id ?? null,
          me_name: me.name ?? null,
          webhookSubscribed,
          webhookSubscriptionError,
        },
      },
      { onConflict: "user_id,business_id" },
    );

    if (metaUpsertError) {
      return fail("Meta token exchange succeeded but failed to store integration mapping.", 500, metaUpsertError.message);
    }

    const activated: IntegrationPlatform[] = [];
    if (facebookPageId) {
      await upsertIntegration({
        companyId: scope.companyId,
        platform: "facebook",
        accessToken,
        metadata: {
          businessId: firstBusiness,
          pageId: facebookPageId,
        },
      });
      activated.push("facebook");
    }
    if (instagramBusinessId) {
      await upsertIntegration({
        companyId: scope.companyId,
        platform: "instagram",
        accessToken,
        metadata: {
          businessId: firstBusiness,
          instagramBusinessId,
        },
      });
      activated.push("instagram");
    }
    if (wabaId) {
      await upsertIntegration({
        companyId: scope.companyId,
        platform: "whatsapp",
        accessToken,
        metadata: {
          businessId: firstBusiness,
          wabaId,
        },
      });
      activated.push("whatsapp");
    }

    return ok({
      success: true,
      businessId: firstBusiness,
      wabaId,
      facebookPageId,
      instagramBusinessId,
      integrationsActivated: activated,
      webhookSubscribed,
      webhookSubscriptionError,
    });
  } catch (error) {
    return fail("Meta embedded signup exchange failed.", 500, error instanceof Error ? error.message : String(error));
  }
}
