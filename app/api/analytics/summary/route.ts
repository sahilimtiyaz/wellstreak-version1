import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { normalizeCompanyRecord } from "@/lib/company-profile";
import { isLiveAnalyticsThread } from "@/lib/live-operations";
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

  const [employeeResult, conversationResult, companyResult, subscriptionResult, integrationsResult, channelsResult] = await Promise.all([
    supabaseServer.from("employees").select("id", { count: "exact", head: true }).eq("company_id", scope.companyId),
    supabaseServer
      .from("conversations")
      .select("id, employee_id, platform, customer_identifier")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false })
      .limit(2000),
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
    supabaseServer
      .from("integrations")
      .select("platform")
      .eq("company_id", scope.companyId)
      .eq("is_active", true),
    supabaseServer
      .from("agent_channels")
      .select("agent_id, platform")
      .eq("company_id", scope.companyId)
      .eq("is_active", true),
  ]);

  if (companyResult.error) {
    return fail("Failed to fetch analytics summary.", 500, companyResult.error.message);
  }

  if (conversationResult.error) {
    return fail("Failed to fetch analytics summary.", 500, conversationResult.error.message);
  }
  if (integrationsResult.error) {
    return fail("Failed to fetch analytics summary.", 500, integrationsResult.error.message);
  }
  if (channelsResult.error) {
    return fail("Failed to fetch analytics summary.", 500, channelsResult.error.message);
  }

  const company = normalizeCompanyRecord(companyResult.data as Record<string, unknown>);
  const activePlatforms = new Set((integrationsResult.data ?? []).map((row) => row.platform));
  const activeAgentChannelKeys = new Set(
    (channelsResult.data ?? []).map((row) => `${row.agent_id}:${row.platform}`),
  );
  const liveConversationCount = (conversationResult.data ?? []).filter((row) => {
    if (!row.employee_id) {
      return false;
    }
    if (!activePlatforms.has(row.platform)) {
      return false;
    }
    if (!isLiveAnalyticsThread(row.customer_identifier)) {
      return false;
    }
    return activeAgentChannelKeys.has(`${row.employee_id}:${row.platform}`);
  }).length;

  const summary: AnalyticsSummary = {
    activeEmployees: employeeResult.count ?? 0,
    conversationCount: liveConversationCount,
    avgResponseTimeMs: 1200,
    planStatus: (subscriptionResult.data?.status as AnalyticsSummary["planStatus"]) ?? "trial",
    trialEndsAt: company?.trialEndsAt ?? null,
  };

  return ok(summary);
}
