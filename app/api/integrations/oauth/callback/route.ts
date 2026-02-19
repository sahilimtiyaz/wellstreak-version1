import { fail } from "@/lib/api";
import { encryptSecret } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import { enforceTrialIntegrationActivation } from "@/lib/trial-limits";

type State = {
  companyId: string;
  platform: "facebook" | "instagram";
  ts: number;
};

function parseState(value: string | null): State | null {
  if (!value) {
    return null;
  }
  try {
    const raw = Buffer.from(value, "base64url").toString("utf8");
    return JSON.parse(raw) as State;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = parseState(url.searchParams.get("state"));
  const error = url.searchParams.get("error_message") || url.searchParams.get("error_description");

  if (error) {
    return fail("OAuth login failed.", 400, error);
  }

  if (!code || !state?.companyId || !state.platform) {
    return fail("OAuth callback payload is incomplete.", 400);
  }
  if (Date.now() - state.ts > 15 * 60 * 1000) {
    return fail("OAuth state expired. Restart integration flow.", 400);
  }

  const appId = process.env.FACEBOOK_APP_ID;
  const appSecret = process.env.FACEBOOK_APP_SECRET;
  const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/oauth/callback`;
  if (!appId || !appSecret) {
    return fail("Missing Facebook OAuth credentials.", 500);
  }

  const tokenUrl = new URL("https://graph.facebook.com/v20.0/oauth/access_token");
  tokenUrl.searchParams.set("client_id", appId);
  tokenUrl.searchParams.set("client_secret", appSecret);
  tokenUrl.searchParams.set("redirect_uri", redirectUri);
  tokenUrl.searchParams.set("code", code);

  const tokenResponse = await fetch(tokenUrl.toString());
  if (!tokenResponse.ok) {
    const details = await tokenResponse.text();
    return fail("Failed to exchange OAuth code.", 400, details);
  }

  const tokenPayload = (await tokenResponse.json()) as { access_token?: string };
  if (!tokenPayload.access_token) {
    return fail("OAuth token exchange returned no access_token.", 400);
  }

  const trialLimit = await enforceTrialIntegrationActivation({
    companyId: state.companyId,
    platform: state.platform,
    shouldActivate: true,
  });
  if (!trialLimit.ok) {
    return fail(trialLimit.message ?? "Trial integration limit reached.", trialLimit.status ?? 403);
  }

  let finalToken = tokenPayload.access_token;
  let tokenExpiresAt: string | null = null;

  const longLivedUrl = new URL("https://graph.facebook.com/v20.0/oauth/access_token");
  longLivedUrl.searchParams.set("grant_type", "fb_exchange_token");
  longLivedUrl.searchParams.set("client_id", appId);
  longLivedUrl.searchParams.set("client_secret", appSecret);
  longLivedUrl.searchParams.set("fb_exchange_token", tokenPayload.access_token);

  const longLivedResponse = await fetch(longLivedUrl.toString());
  if (longLivedResponse.ok) {
    const longLivedPayload = (await longLivedResponse.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    if (longLivedPayload.access_token) {
      finalToken = longLivedPayload.access_token;
    }
    if (typeof longLivedPayload.expires_in === "number" && longLivedPayload.expires_in > 0) {
      tokenExpiresAt = new Date(Date.now() + longLivedPayload.expires_in * 1000).toISOString();
    }
  }

  const { error: upsertError } = await supabaseServer
    .from("integrations")
    .upsert(
      {
        company_id: state.companyId,
        platform: state.platform,
        access_token: encryptSecret(finalToken),
        token_expires_at: tokenExpiresAt,
        metadata: {
          source: "oauth",
          connected_at: new Date().toISOString(),
        },
        is_active: true,
      },
      { onConflict: "company_id,platform" },
    );

  if (upsertError) {
    return fail("OAuth success but failed to store integration.", 500, upsertError.message);
  }

  const redirect = `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/integrations?status=oauth_connected&platform=${state.platform}`;
  return Response.redirect(redirect, 302);
}
