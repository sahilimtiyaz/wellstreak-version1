import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { encryptSecret, isSameOriginRequest } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { IntegrationPlatform } from "@/lib/types";
import { enforceTrialIntegrationActivation } from "@/lib/trial-limits";

const META_GRAPH_VERSION = process.env.META_GRAPH_VERSION ?? "v21.0";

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

type PhoneNumberRecord = {
  id?: string;
  display_phone_number?: string;
  verified_name?: string;
};

async function graphGet<T extends Record<string, unknown>>(
  path: string,
  accessToken: string,
  query: Record<string, string> = {},
) {
  const url = new URL(`https://graph.facebook.com/${META_GRAPH_VERSION}/${path.replace(/^\//, "")}`);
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
  const response = await fetch(`https://graph.facebook.com/${META_GRAPH_VERSION}/${path.replace(/^\//, "")}`, {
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
    const tokenUrl = new URL(`https://graph.facebook.com/${META_GRAPH_VERSION}/oauth/access_token`);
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

    let accessToken = tokenPayload.access_token ?? "";
    let accessTokenExpiresIn = tokenPayload.expires_in;
    if (!accessToken) {
      return fail("Token exchange returned no access token.", 400);
    }

    const longLivedUrl = new URL(`https://graph.facebook.com/${META_GRAPH_VERSION}/oauth/access_token`);
    longLivedUrl.searchParams.set("grant_type", "fb_exchange_token");
    longLivedUrl.searchParams.set("client_id", appId);
    longLivedUrl.searchParams.set("client_secret", appSecret);
    longLivedUrl.searchParams.set("fb_exchange_token", accessToken);

    const longLivedResponse = await fetch(longLivedUrl.toString());
    if (longLivedResponse.ok) {
      const longLivedPayload = (await longLivedResponse.json().catch(() => null)) as
        | { access_token?: string; expires_in?: number }
        | null;
      if (longLivedPayload?.access_token) {
        accessToken = longLivedPayload.access_token;
        accessTokenExpiresIn = longLivedPayload.expires_in;
      }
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
    const facebookPageName = firstPage?.name ?? null;
    const instagramBusinessId = firstPage?.connected_instagram_account?.id ?? null;
    let instagramUsername: string | null = null;
    if (instagramBusinessId) {
      try {
        const igProfile = await graphGet<{ username?: string }>(instagramBusinessId, accessToken, {
          fields: "id,username",
        });
        instagramUsername = igProfile.username ?? null;
      } catch {
        instagramUsername = null;
      }
    }

    let wabaId: string | null = null;
    let phoneNumberId: string | null = null;
    let phoneNumberDisplay: string | null = null;
    let phoneVerifiedName: string | null = null;
    if (firstBusiness) {
      const wabas = await graphGet<GraphListResponse<WabaRecord>>(
        `${firstBusiness}/owned_whatsapp_business_accounts`,
        accessToken,
        { fields: "id,name", limit: "25" },
      );
      wabaId = (wabas.data ?? []).find((item) => item?.id)?.id ?? null;
      if (wabaId) {
        const phoneNumbers = await graphGet<GraphListResponse<PhoneNumberRecord>>(
          `${wabaId}/phone_numbers`,
          accessToken,
          { fields: "id,display_phone_number,verified_name", limit: "25" },
        );
        const firstPhone = (phoneNumbers.data ?? []).find((item) => item?.id) ?? null;
        phoneNumberId = firstPhone?.id ?? null;
        phoneNumberDisplay = firstPhone?.display_phone_number ?? null;
        phoneVerifiedName = firstPhone?.verified_name ?? null;
      }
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
      typeof accessTokenExpiresIn === "number" && accessTokenExpiresIn > 0
        ? new Date(Date.now() + accessTokenExpiresIn * 1000).toISOString()
        : null;

    const { error: metaUpsertError } = await supabaseServer.from("meta_integrations").upsert(
      {
        user_id: scope.userId,
        business_id: firstBusiness,
        waba_id: wabaId,
        phone_number_id: phoneNumberId,
        phone_number_display: phoneNumberDisplay,
        phone_verified_name: phoneVerifiedName,
        facebook_page_id: facebookPageId,
        instagram_business_id: instagramBusinessId,
        access_token: encryptSecret(accessToken),
        token_expires_at: tokenExpiresAt,
        status: "connected",
        metadata: {
          source: "embedded_signup",
          me_id: me.id ?? null,
          me_name: me.name ?? null,
          facebook_page_name: facebookPageName,
          instagram_username: instagramUsername,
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
          pageName: facebookPageName,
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
          instagramUsername,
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
          phoneNumberId,
          phoneNumberDisplay,
          phoneVerifiedName,
        },
      });
      activated.push("whatsapp");
    }

    return ok({
      success: true,
      businessId: firstBusiness,
      wabaId,
      phoneNumberId,
      phoneNumberDisplay,
      facebookPageId,
      facebookPageName,
      instagramBusinessId,
      instagramUsername,
      integrationsActivated: activated,
      webhookSubscribed,
      webhookSubscriptionError,
    });
  } catch (error) {
    return fail("Meta embedded signup exchange failed.", 500, error instanceof Error ? error.message : String(error));
  }
}
