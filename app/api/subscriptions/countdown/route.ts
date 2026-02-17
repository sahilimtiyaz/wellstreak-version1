import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { normalizeCompanyRecord } from "@/lib/company-profile";
import { checkRateLimit } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

function getSecondsRemaining(targetDate: string | null) {
  if (!targetDate) {
    return null;
  }
  const diff = Math.floor((new Date(targetDate).getTime() - Date.now()) / 1000);
  return Math.max(diff, 0);
}

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`subscriptions:countdown:${scope.companyId}`, 120, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const [companyResult, subscriptionResult] = await Promise.all([
    supabaseServer.from("companies").select("*").eq("id", scope.companyId).maybeSingle(),
    supabaseServer
      .from("subscriptions")
      .select("id, status, plan_type, trial_ends_at, next_billing_at, started_at, ends_at, created_at")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  if (companyResult.error) {
    return fail("Failed to fetch company trial data.", 500, companyResult.error.message);
  }
  if (subscriptionResult.error) {
    return fail("Failed to fetch subscription countdown.", 500, subscriptionResult.error.message);
  }

  const company = normalizeCompanyRecord(companyResult.data as Record<string, unknown>);
  const subscriptionHistory = subscriptionResult.data ?? [];
  const latestSubscription = subscriptionHistory[0] ?? null;
  const trialUsed = subscriptionHistory.length > 0 || Boolean(company?.trialEndsAt);
  const trialEligible = !trialUsed;

  const isTrial = !latestSubscription || latestSubscription.status === "trial";
  const trialEndsAt =
    latestSubscription?.trial_ends_at ??
    company?.trialEndsAt ??
    null;
  const trialSecondsRemaining = getSecondsRemaining(trialEndsAt);

  const nextBillingAt = latestSubscription?.next_billing_at ?? latestSubscription?.ends_at ?? null;

  return ok({
    mode: isTrial ? "trial" : "active",
    status: latestSubscription?.status ?? "trial",
    trialEndsAt,
    trialSecondsRemaining,
    trialDaysRemaining: trialSecondsRemaining === null ? null : Math.max(0, Math.ceil(trialSecondsRemaining / 86_400)),
    trialUsed,
    trialEligible,
    nextBillingAt,
    nextBillingSecondsRemaining: getSecondsRemaining(nextBillingAt),
  });
}
