import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

async function assertSuperAdmin(userId: string | undefined) {
  if (!userId) {
    return false;
  }
  const { data } = await supabaseServer.from("users").select("role").eq("id", userId).maybeSingle();
  return data?.role === "super_admin";
}

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`admin:overview:${scope.userId}`, 80, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const isSuperAdmin = await assertSuperAdmin(scope.userId);
  if (!isSuperAdmin) {
    return fail("Super admin access required.", 403);
  }

  const [companies, users, subscriptions, auditLogs, aiUsage] = await Promise.all([
    supabaseServer.from("companies").select("id, company_name, name, created_at, is_banned"),
    supabaseServer.from("users").select("id, email, role, company_id, created_at"),
    supabaseServer.from("subscriptions").select("status, amount_paid, currency, created_at"),
    supabaseServer
      .from("audit_logs")
      .select("id, action, resource, company_id, user_id, created_at")
      .order("created_at", { ascending: false })
      .limit(200),
    supabaseServer
      .from("ai_usage_logs")
      .select("provider, status, estimated_cost_usd, created_at")
      .order("created_at", { ascending: false })
      .limit(5000),
  ]);

  const errors = [companies.error, users.error, subscriptions.error, auditLogs.error, aiUsage.error].filter(Boolean);
  if (errors.length > 0) {
    return fail("Failed to load admin overview.", 500, errors.map((item) => item?.message).join(" | "));
  }

  const revenue = (subscriptions.data ?? [])
    .filter((item) => item.status === "active")
    .reduce((sum, item) => sum + Number(item.amount_paid ?? 0), 0);
  const totalAiCostUsd = (aiUsage.data ?? []).reduce((sum, item) => sum + Number(item.estimated_cost_usd ?? 0), 0);
  const apiCalls = (aiUsage.data ?? []).length;

  return ok({
    totals: {
      companies: (companies.data ?? []).length,
      users: (users.data ?? []).length,
      activeSubscriptions: (subscriptions.data ?? []).filter((item) => item.status === "active").length,
      revenue,
      apiCalls,
      totalAiCostUsd: Number(totalAiCostUsd.toFixed(6)),
    },
    companies: companies.data ?? [],
    users: users.data ?? [],
    aiUsage: aiUsage.data ?? [],
    logs: auditLogs.data ?? [],
  });
}
