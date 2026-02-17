import { FREE_TRIAL_DAYS } from "@/lib/constants";
import { supabaseServer } from "@/lib/supabase-server";

export async function ensureCompanySubscriptionRecord(params: {
  companyId: string;
  planType?: string | null;
  trialEndsAt?: string | null;
}) {
  const existing = await supabaseServer
    .from("subscriptions")
    .select("id, status, trial_ends_at, plan_type")
    .eq("company_id", params.companyId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing.error) {
    return {
      ok: false as const,
      error: existing.error.message,
      record: null,
    };
  }

  if (existing.data) {
    return {
      ok: true as const,
      error: null,
      record: existing.data,
    };
  }

  const trialEndsAt =
    params.trialEndsAt ??
    (() => {
      const date = new Date();
      date.setDate(date.getDate() + FREE_TRIAL_DAYS);
      return date.toISOString();
    })();

  const insert = await supabaseServer
    .from("subscriptions")
    .insert({
      company_id: params.companyId,
      plan_type: params.planType ?? "single_monthly",
      status: "trial",
      started_at: new Date().toISOString(),
      trial_ends_at: trialEndsAt,
      ends_at: trialEndsAt,
      next_billing_at: trialEndsAt,
      currency: "INR",
      amount_paid: 0,
    })
    .select("id, status, trial_ends_at, plan_type")
    .single();

  if (insert.error || !insert.data) {
    return {
      ok: false as const,
      error: insert.error?.message ?? "Failed to create trial subscription.",
      record: null,
    };
  }

  return {
    ok: true as const,
    error: null,
    record: insert.data,
  };
}
