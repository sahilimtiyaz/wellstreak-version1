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
      .select("status, trial_ends_at, next_billing_at, started_at, ends_at, created_at")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (companyResult.error) {
    return fail("Failed to fetch company trial data.", 500, companyResult.error.message);
  }
  if (subscriptionResult.error) {
    return fail("Failed to fetch subscription countdown.", 500, subscriptionResult.error.message);
  }

  const company = normalizeCompanyRecord(companyResult.data as Record<string, unknown>);
  const subscription = subscriptionResult.data;

  const isTrial = !subscription || subscription.status === "trial";
  const trialEndsAt =
    subscription?.trial_ends_at ??
    company?.trialEndsAt ??
    null;

  const nextBillingAt = subscription?.next_billing_at ?? subscription?.ends_at ?? null;

  return ok({
    mode: isTrial ? "trial" : "active",
    status: subscription?.status ?? "trial",
    trialEndsAt,
    trialSecondsRemaining: getSecondsRemaining(trialEndsAt),
    nextBillingAt,
    nextBillingSecondsRemaining: getSecondsRemaining(nextBillingAt),
  });
}
