import { fail, ok, resolveCompanyScope } from "@/lib/api";
import type { IntegrationPlatform } from "@/lib/types";
import { supabaseServer } from "@/lib/supabase-server";
import { enforceTrialIntegrationActivation } from "@/lib/trial-limits";

type TogglePayload = {
  platform: IntegrationPlatform;
  isActive: boolean;
};

export async function PUT(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
    requireActiveSubscription: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const body = (await request.json()) as TogglePayload;
  if (!body.platform || typeof body.isActive !== "boolean") {
    return fail("platform and isActive are required.", 400);
  }

  const trialLimit = await enforceTrialIntegrationActivation({
    companyId: scope.companyId,
    platform: body.platform,
    shouldActivate: body.isActive,
  });
  if (!trialLimit.ok) {
    return fail(trialLimit.message ?? "Trial integration limit reached.", trialLimit.status ?? 403);
  }

  const { data, error } = await supabaseServer
    .from("integrations")
    .update({ is_active: body.isActive })
    .eq("company_id", scope.companyId)
    .eq("platform", body.platform)
    .select("*")
    .single();

  if (error || !data) {
    return fail("Failed to update integration status.", 500, error?.message);
  }

  return ok(data);
}
