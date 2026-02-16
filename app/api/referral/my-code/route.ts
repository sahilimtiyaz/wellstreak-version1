import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

function generateCode(userId: string) {
  return `WS-${userId.replace(/-/g, "").slice(0, 8).toUpperCase()}`;
}

export async function GET(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.userId) {
    return fail("Missing x-user-id header.", 401);
  }

  const { data: user } = await supabaseServer
    .from("users")
    .select("id, referral_code")
    .eq("id", scope.userId)
    .single();

  if (!user) {
    return fail("User not found.", 404);
  }

  if (user.referral_code) {
    return ok({ referralCode: user.referral_code });
  }

  const newCode = generateCode(scope.userId);
  const { error } = await supabaseServer
    .from("users")
    .update({ referral_code: newCode })
    .eq("id", scope.userId);

  if (error) {
    return fail("Failed to assign referral code.", 500, error.message);
  }

  return ok({ referralCode: newCode });
}
