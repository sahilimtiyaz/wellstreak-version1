import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const { data: user, error: userError } = await supabaseServer
    .from("users")
    .select("id, referral_code")
    .eq("id", scope.userId)
    .maybeSingle();
  if (userError) {
    return fail("Failed to fetch referral profile.", 500, userError.message);
  }

  const { data, error } = await supabaseServer
    .from("referrals")
    .select("id, status, commission_percent, commission_amount, discount_percent, referral_code, created_at, paid_at")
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
  const totalCommissionAmount = (data ?? []).reduce(
    (sum, item) => sum + Number(item.commission_amount ?? 0),
    0,
  );
  const referralCode = user?.referral_code ?? null;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  const referralLink = referralCode ? `${appUrl.replace(/\/$/, "")}/signup?ref=${encodeURIComponent(referralCode)}` : null;

  return ok({
    referralCode,
    referralLink,
    totalReferrals,
    paidReferrals,
    totalCommissionPercent,
    totalCommissionAmount,
    items: data ?? [],
  });
}
