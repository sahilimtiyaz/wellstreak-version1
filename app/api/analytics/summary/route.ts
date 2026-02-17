import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { normalizeCompanyRecord } from "@/lib/company-profile";
import { supabaseServer } from "@/lib/supabase-server";
import type { AnalyticsSummary } from "@/lib/types";

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const [employeeResult, conversationResult, companyResult, subscriptionResult] = await Promise.all([
    supabaseServer.from("employees").select("id", { count: "exact", head: true }).eq("company_id", scope.companyId),
    supabaseServer
      .from("conversations")
      .select("id", { count: "exact", head: true })
      .eq("company_id", scope.companyId),
    supabaseServer
      .from("companies")
      .select("*")
      .eq("id", scope.companyId)
      .single(),
    supabaseServer
      .from("subscriptions")
      .select("status")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (companyResult.error) {
    return fail("Failed to fetch analytics summary.", 500, companyResult.error.message);
  }

  const company = normalizeCompanyRecord(companyResult.data as Record<string, unknown>);

  const summary: AnalyticsSummary = {
    activeEmployees: employeeResult.count ?? 0,
    conversationCount: conversationResult.count ?? 0,
    avgResponseTimeMs: 1200,
    planStatus: (subscriptionResult.data?.status as AnalyticsSummary["planStatus"]) ?? "trial",
    trialEndsAt: company?.trialEndsAt ?? null,
  };

  return ok(summary);
}
