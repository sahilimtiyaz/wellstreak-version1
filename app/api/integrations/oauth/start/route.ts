import { fail } from "@/lib/api";

type Platform = "facebook" | "instagram";

function buildState(companyId: string, platform: Platform) {
  return Buffer.from(JSON.stringify({ companyId, platform, ts: Date.now() })).toString("base64url");
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const platform = url.searchParams.get("platform") as Platform | null;
  const companyId = url.searchParams.get("companyId");

  if (!platform || !companyId) {
    return fail("platform and companyId are required.", 400);
  }

  const appId = process.env.FACEBOOK_APP_ID;
  const callbackUrl = `${process.env.NEXT_PUBLIC_APP_URL}/api/integrations/oauth/callback`;
  if (!appId) {
    return fail("Missing FACEBOOK_APP_ID.", 500);
  }

  const state = buildState(companyId, platform);
  const scopes =
    platform === "instagram"
      ? ["instagram_basic", "pages_show_list", "instagram_manage_messages"].join(",")
      : ["pages_show_list", "pages_messaging", "pages_manage_metadata"].join(",");

  const redirect = new URL("https://www.facebook.com/v20.0/dialog/oauth");
  redirect.searchParams.set("client_id", appId);
  redirect.searchParams.set("redirect_uri", callbackUrl);
  redirect.searchParams.set("response_type", "code");
  redirect.searchParams.set("scope", scopes);
  redirect.searchParams.set("state", state);

  return Response.redirect(redirect.toString(), 302);
}

