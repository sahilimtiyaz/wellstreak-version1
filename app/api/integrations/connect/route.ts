import { fail, ok, resolveCompanyScope } from "@/lib/api";
import type { IntegrationPlatform } from "@/lib/types";
import { encryptSecret } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import { enforceTrialIntegrationActivation } from "@/lib/trial-limits";

type ConnectIntegrationPayload = {
  platform: IntegrationPlatform;
  accessToken?: string;
};

export async function POST(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
    requireActiveSubscription: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const body = (await request.json()) as ConnectIntegrationPayload;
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

  const { data, error } = await supabaseServer
    .from("integrations")
    .upsert(
      {
        company_id: scope.companyId,
        platform: body.platform,
        access_token: body.accessToken ? encryptSecret(body.accessToken) : null,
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
