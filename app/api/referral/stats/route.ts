import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.userId) {
    return fail("Missing x-user-id header.", 401);
  }

  const { data, error } = await supabaseServer
    .from("referrals")
    .select("id, status, commission_percent, created_at")
    .eq("referrer_user_id", scope.userId);

  if (error) {
    return fail("Failed to fetch referral stats.", 500, error.message);
  }

  const totalReferrals = (data ?? []).length;
  const paidReferrals = (data ?? []).filter((item) => item.status === "paid").length;
  const totalCommissionPercent = (data ?? []).reduce(
    (sum, item) => sum + (item.commission_percent ?? 0),
    0,
  );

  return ok({
    totalReferrals,
    paidReferrals,
    totalCommissionPercent,
    items: data ?? [],
  });
}
