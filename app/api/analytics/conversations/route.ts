import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { isLiveAnalyticsThread } from "@/lib/live-operations";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limitParam = new URL(request.url).searchParams.get("limit");
  const limit = limitParam ? Number.parseInt(limitParam, 10) : 50;
  const safeLimit = Number.isNaN(limit) ? 50 : Math.min(Math.max(limit, 1), 200);

  const [conversationsResult, integrationsResult, channelsResult] = await Promise.all([
    supabaseServer
      .from("conversations")
      .select("id, employee_id, platform, customer_identifier, message, sender, created_at")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false })
      .limit(400),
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

  if (conversationsResult.error) {
    return fail("Failed to fetch conversation analytics.", 500, conversationsResult.error.message);
  }
  if (integrationsResult.error) {
    return fail("Failed to fetch integration analytics.", 500, integrationsResult.error.message);
  }
  if (channelsResult.error) {
    return fail("Failed to fetch channel analytics.", 500, channelsResult.error.message);
  }

  const activePlatforms = new Set((integrationsResult.data ?? []).map((row) => row.platform));
  const activeAgentChannelKeys = new Set(
    (channelsResult.data ?? []).map((row) => `${row.agent_id}:${row.platform}`),
  );
  const filtered = (conversationsResult.data ?? [])
    .filter((row) => {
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
    })
    .slice(0, safeLimit);

  return ok(filtered);
}
