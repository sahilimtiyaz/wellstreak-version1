import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import type { IntegrationPlatform } from "@/lib/types";
import { supabaseServer } from "@/lib/supabase-server";

type ConnectIntegrationPayload = {
  platform: IntegrationPlatform;
  accessToken?: string;
};

export async function POST(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const body = (await request.json()) as ConnectIntegrationPayload;
  if (!body.platform) {
    return fail("platform is required.", 400);
  }

  const { data, error } = await supabaseServer
    .from("integrations")
    .upsert(
      {
        company_id: scope.companyId,
        platform: body.platform,
        access_token: body.accessToken ?? null,
        is_active: true,
      },
      {
        onConflict: "company_id,platform",
      },
    )
    .select("*")
    .single();

  if (error || !data) {
    return fail("Failed to connect integration.", 500, error?.message);
  }

  return ok(data, 201);
}
