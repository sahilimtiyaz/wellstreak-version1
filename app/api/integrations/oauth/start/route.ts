import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { buildIntegrationOAuthState } from "@/lib/integration-oauth-state";
import { isSameOriginRequest } from "@/lib/security";
import { enforceTrialIntegrationActivation } from "@/lib/trial-limits";

type Platform = "facebook" | "instagram";

type StartPayload = {
  platform: Platform;
};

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

  const body = (await request.json().catch(() => ({}))) as StartPayload;
  const platform = body.platform;
  if (!platform || !["facebook", "instagram"].includes(platform)) {
    return fail("platform must be facebook or instagram.", 400);
  }

  if (!scope.userId) {
    return fail("Missing user scope.", 401);
  }

  const trialLimit = await enforceTrialIntegrationActivation({
    companyId: scope.companyId,
    platform,
    shouldActivate: true,
  });
  if (!trialLimit.ok) {
    return fail(trialLimit.message ?? "Trial integration limit reached.", trialLimit.status ?? 403);
  }

  const appId = process.env.FACEBOOK_APP_ID;
  const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/oauth/callback`;
  if (!appId) {
    return fail("Missing FACEBOOK_APP_ID.", 500);
  }
  if (!process.env.NEXT_PUBLIC_APP_URL) {
    return fail("Missing NEXT_PUBLIC_APP_URL.", 500);
  }

  const state = buildIntegrationOAuthState({
    companyId: scope.companyId,
    userId: scope.userId,
    platform,
  });
  const scopes =
    platform === "instagram"
      ? [
          "public_profile",
          "instagram_basic",
          "instagram_manage_messages",
          "pages_show_list",
          "pages_read_engagement",
          "business_management",
        ].join(",")
      : [
          "public_profile",
          "pages_show_list",
          "pages_read_engagement",
          "pages_messaging",
          "pages_manage_metadata",
          "pages_utility_messaging",
          "business_management",
        ].join(",");

  const redirect = new URL("https://www.facebook.com/v20.0/dialog/oauth");
  redirect.searchParams.set("client_id", appId);
  redirect.searchParams.set("redirect_uri", callbackUrl);
  redirect.searchParams.set("response_type", "code");
  redirect.searchParams.set("scope", scopes);
  redirect.searchParams.set("state", state);

  return ok({ redirectUrl: redirect.toString() });
}
