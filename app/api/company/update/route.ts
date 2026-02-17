import { fail, ok, resolveCompanyScope } from "@/lib/api";
import {
  buildCompanyUpdatePayloadVariants,
  isCompaniesSchemaCacheError,
  normalizeCompanyRecord,
} from "@/lib/company-profile";
import { supabaseServer } from "@/lib/supabase-server";

type CompanyUpdatePayload = {
  companyName?: string;
  industry?: string;
  size?: string;
  country?: string;
};

export async function PUT(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const body = (await request.json()) as CompanyUpdatePayload;
  const variants = buildCompanyUpdatePayloadVariants({
    companyName: body.companyName,
    industry: body.industry,
    size: body.size,
    country: body.country,
  });

  if (variants.length === 0) {
    return fail("No valid fields provided for update.", 400);
  }

  let lastErrorMessage: string | null = null;

  for (const payload of variants) {
    const attempt = await supabaseServer
      .from("companies")
      .update(payload)
      .eq("id", scope.companyId)
      .select("*")
      .single();

    if (!attempt.error && attempt.data) {
      const normalized = normalizeCompanyRecord(attempt.data as Record<string, unknown>, {
        companyName: body.companyName,
      });

      if (!normalized) {
        return ok(attempt.data);
      }

      return ok({
        id: normalized.id,
        company_name: normalized.companyName,
        companyName: normalized.companyName,
        subscription_plan: normalized.subscriptionPlan,
        subscriptionPlan: normalized.subscriptionPlan,
        trial_ends_at: normalized.trialEndsAt,
        trialEndsAt: normalized.trialEndsAt,
      });
    }

    lastErrorMessage = attempt.error?.message ?? lastErrorMessage;

    if (!isCompaniesSchemaCacheError(attempt.error)) {
      break;
    }
  }

  return fail("Failed to update company.", 500, lastErrorMessage);
}
