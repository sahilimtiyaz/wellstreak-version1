import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { normalizeCompanyRecord } from "@/lib/company-profile";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const { data, error } = await supabaseServer
    .from("companies")
    .select("*")
    .eq("id", scope.companyId)
    .single();

  if (error || !data) {
    return fail("Company not found.", 404, error?.message);
  }

  const normalized = normalizeCompanyRecord(data as Record<string, unknown>);
  if (!normalized) {
    return ok(data);
  }

  return ok({
    ...data,
    company_name: normalized.companyName,
    companyName: normalized.companyName,
    subscription_plan: normalized.subscriptionPlan,
    subscriptionPlan: normalized.subscriptionPlan,
    trial_ends_at: normalized.trialEndsAt,
    trialEndsAt: normalized.trialEndsAt,
  });
}
