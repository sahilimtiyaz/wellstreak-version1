import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  if (!["owner", "admin", "super_admin"].includes(scoped.role ?? "")) {
    return fail("Owner/Admin access required.", 403);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`settings:export:${scope.companyId}`, 10, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const [company, users, agents, integrations, conversations, subscriptions, referrals] = await Promise.all([
    supabaseServer.from("companies").select("*").eq("id", scope.companyId).maybeSingle(),
    supabaseServer.from("users").select("*").eq("company_id", scope.companyId),
    supabaseServer.from("ai_agents").select("*").eq("company_id", scope.companyId),
    supabaseServer.from("integrations").select("*").eq("company_id", scope.companyId),
    supabaseServer.from("conversations").select("*").eq("company_id", scope.companyId).limit(5000),
    supabaseServer.from("subscriptions").select("*").eq("company_id", scope.companyId),
    supabaseServer
      .from("referrals")
      .select("*")
      .or(`referred_company_id.eq.${scope.companyId},referrer_user_id.eq.${scope.userId ?? ""}`),
  ]);

  const errors = [company.error, users.error, agents.error, integrations.error, conversations.error, subscriptions.error, referrals.error].filter(Boolean);
  if (errors.length > 0) {
    return fail("Failed to export data.", 500, errors.map((item) => item?.message).join(" | "));
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "data_exported",
    resource: "settings",
    details: { format: "json" },
  });

  return ok({
    exportedAt: new Date().toISOString(),
    company: company.data,
    users: users.data ?? [],
    agents: agents.data ?? [],
    integrations: integrations.data ?? [],
    conversations: conversations.data ?? [],
    subscriptions: subscriptions.data ?? [],
    referrals: referrals.data ?? [],
  });
}
