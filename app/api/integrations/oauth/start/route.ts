import { fail } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";
import { enforceTrialIntegrationActivation } from "@/lib/trial-limits";

type Platform = "facebook" | "instagram";

function buildState(companyId: string, platform: Platform) {
  return Buffer.from(JSON.stringify({ companyId, platform, ts: Date.now() })).toString("base64url");
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const platform = url.searchParams.get("platform") as Platform | null;
  const companyId = url.searchParams.get("companyId");
  const userId = url.searchParams.get("userId");

  if (!platform || !companyId || !userId) {
    return fail("platform, companyId, and userId are required.", 400);
  }

  const userLookup = await supabaseServer
    .from("users")
    .select("company_id, role")
    .eq("id", userId)
    .maybeSingle();
  if (userLookup.error || !userLookup.data) {
    return fail("User not found.", 401, userLookup.error?.message);
  }
  if (userLookup.data.company_id !== companyId && userLookup.data.role !== "super_admin") {
    return fail("User is not authorized for this workspace.", 403);
  }

  const trialLimit = await enforceTrialIntegrationActivation({
    companyId,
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

  const state = buildState(companyId, platform);
  const scopes =
    platform === "instagram"
      ? [
          "instagram_basic",
          "instagram_manage_messages",
          "pages_show_list",
          "pages_read_engagement",
          "business_management",
        ].join(",")
      : [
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

  return Response.redirect(redirect.toString(), 302);
}
