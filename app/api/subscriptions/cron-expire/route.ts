import { fail, ok } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return fail("Unauthorized cron request.", 401);
  }

  const nowIso = new Date().toISOString();

  const [activeExpireResult, trialExpireResult, companiesResult] = await Promise.all([
    supabaseServer
      .from("subscriptions")
      .update({ status: "expired" })
      .lt("ends_at", nowIso)
      .in("status", ["pending", "active"])
      .select("id"),
    supabaseServer
      .from("subscriptions")
      .update({ status: "expired" })
      .lt("trial_ends_at", nowIso)
      .eq("status", "trial")
      .select("id"),
    supabaseServer
      .from("companies")
      .update({ subscription_plan: "trial" })
      .lt("trial_ends_at", nowIso)
      .select("id"),
  ]);

  if (activeExpireResult.error) {
    return fail("Failed to expire subscriptions.", 500, activeExpireResult.error.message);
  }

  if (trialExpireResult.error) {
    return fail("Failed to expire trial subscriptions.", 500, trialExpireResult.error.message);
  }

  if (companiesResult.error) {
    return fail("Failed to process trial expiry.", 500, companiesResult.error.message);
  }

  return ok({
    expiredSubscriptions: (activeExpireResult.data ?? []).length + (trialExpireResult.data ?? []).length,
    updatedCompanies: (companiesResult.data ?? []).length,
  });
}
