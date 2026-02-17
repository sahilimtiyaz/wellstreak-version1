import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { FREE_TRIAL_DAYS } from "@/lib/constants";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

function secondsRemaining(target: string | null) {
  if (!target) {
    return 0;
  }
  return Math.max(0, Math.floor((new Date(target).getTime() - Date.now()) / 1000));
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  if (!["owner", "admin", "super_admin"].includes(scoped.role ?? "")) {
    return fail("Owner/Admin access required.", 403);
  }

  const limiter = checkRateLimit(`subscriptions:start-trial:${scope.companyId}`, 8, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const historyResult = await supabaseServer
    .from("subscriptions")
    .select("id, status, trial_ends_at, next_billing_at")
    .eq("company_id", scope.companyId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (historyResult.error) {
    return fail("Failed to validate trial eligibility.", 500, historyResult.error.message);
  }

  if (historyResult.data) {
    const activeTrialSeconds = secondsRemaining(historyResult.data.trial_ends_at);
    if (historyResult.data.status === "trial" && activeTrialSeconds > 0) {
      return ok({
        mode: "trial",
        status: historyResult.data.status,
        trialEndsAt: historyResult.data.trial_ends_at,
        trialSecondsRemaining: activeTrialSeconds,
        trialDaysRemaining: Math.max(0, Math.ceil(activeTrialSeconds / 86_400)),
        trialUsed: true,
        trialEligible: false,
        nextBillingAt: historyResult.data.next_billing_at ?? historyResult.data.trial_ends_at,
        nextBillingSecondsRemaining: secondsRemaining(
          historyResult.data.next_billing_at ?? historyResult.data.trial_ends_at,
        ),
      });
    }

    return fail("Free trial is only available once for first-time signup workspaces.", 409);
  }

  const now = new Date();
  const trialEndsAt = new Date(now.getTime() + FREE_TRIAL_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const insertResult = await supabaseServer
    .from("subscriptions")
    .insert({
      company_id: scope.companyId,
      plan_type: "trial",
      status: "trial",
      started_at: now.toISOString(),
      ends_at: trialEndsAt,
      trial_ends_at: trialEndsAt,
      next_billing_at: trialEndsAt,
      currency: "INR",
      amount_paid: 0,
    })
    .select("id, status, trial_ends_at, next_billing_at")
    .single();

  if (insertResult.error || !insertResult.data) {
    return fail("Failed to start free trial.", 500, insertResult.error?.message);
  }

  const companyUpdate = await supabaseServer
    .from("companies")
    .update({
      subscription_plan: "trial",
      trial_ends_at: trialEndsAt,
    })
    .eq("id", scope.companyId);

  if (companyUpdate.error) {
    return fail("Trial started but company profile update failed.", 500, companyUpdate.error.message);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "trial_started",
    resource: "subscriptions",
    details: {
      trialEndsAt,
      trialDays: FREE_TRIAL_DAYS,
    },
  });

  return ok({
    mode: "trial",
    status: insertResult.data.status,
    trialEndsAt: insertResult.data.trial_ends_at,
    trialSecondsRemaining: secondsRemaining(insertResult.data.trial_ends_at ?? trialEndsAt),
    trialDaysRemaining: FREE_TRIAL_DAYS,
    trialUsed: true,
    trialEligible: false,
    nextBillingAt: insertResult.data.next_billing_at,
    nextBillingSecondsRemaining: secondsRemaining(insertResult.data.next_billing_at ?? trialEndsAt),
  });
}
