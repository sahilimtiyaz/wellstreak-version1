import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

function generateCode(userId: string, attempt: number) {
  const core = userId.replace(/-/g, "").slice(0, 6).toUpperCase();
  const salt = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `WS${core}${attempt}${salt}`;
}

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  const userId = scope.userId;
  if (!userId) {
    return fail("Missing x-user-id header.", 401);
  }

  const { data: user } = await supabaseServer
    .from("users")
    .select("id, referral_code")
    .eq("id", userId)
    .single();

  if (!user) {
    return fail("User not found.", 404);
  }

  if (user.referral_code) {
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
    return ok({
      referralCode: user.referral_code,
      referralLink: `${appUrl}/signup?ref=${encodeURIComponent(user.referral_code)}`,
    });
  }

  let newCode = "";
  let assignError: string | null = null;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    newCode = generateCode(userId, attempt);
    const { error } = await supabaseServer
      .from("users")
      .update({ referral_code: newCode })
      .eq("id", userId);
    if (!error) {
      assignError = null;
      break;
    }
    assignError = error.message;
  }

  if (assignError) {
    return fail("Failed to assign referral code.", 500, assignError);
  }

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
  return ok({
    referralCode: newCode,
    referralLink: `${appUrl}/signup?ref=${encodeURIComponent(newCode)}`,
  });
}
