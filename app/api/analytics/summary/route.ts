import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";
import type { AnalyticsSummary } from "@/lib/types";

export async function GET(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const [employeeResult, conversationResult, companyResult, subscriptionResult] = await Promise.all([
    supabaseServer.from("employees").select("id", { count: "exact", head: true }).eq("company_id", scope.companyId),
    supabaseServer
      .from("conversations")
      .select("id", { count: "exact", head: true })
      .eq("company_id", scope.companyId),
    supabaseServer
      .from("companies")
      .select("trial_ends_at")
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

  const summary: AnalyticsSummary = {
    activeEmployees: employeeResult.count ?? 0,
    conversationCount: conversationResult.count ?? 0,
    avgResponseTimeMs: 1200,
    planStatus: (subscriptionResult.data?.status as AnalyticsSummary["planStatus"]) ?? "trial",
    trialEndsAt: companyResult.data?.trial_ends_at ?? null,
  };

  return ok(summary);
}
