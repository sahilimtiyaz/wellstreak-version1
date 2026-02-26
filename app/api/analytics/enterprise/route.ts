import { startOfDay } from "date-fns";
import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { isLiveAnalyticsThread } from "@/lib/live-operations";
import { checkRateLimit } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type ConversationRow = {
  employee_id: string | null;
  platform: string;
  sender: "user" | "ai";
  customer_identifier: string;
  message: string;
  created_at: string;
};

type UsageRow = {
  estimated_cost_usd: number | null;
  created_at: string;
  metadata: Record<string, unknown> | null;
};

function calculateAvgResponseTime(rows: ConversationRow[]) {
  const byCustomer = new Map<string, ConversationRow[]>();

  rows.forEach((row) => {
    const key = `${row.platform}:${row.customer_identifier}`;
    const list = byCustomer.get(key) ?? [];
    list.push(row);
    byCustomer.set(key, list);
  });

  const diffs: number[] = [];
  byCustomer.forEach((list) => {
    const sorted = [...list].sort((a, b) =>
      a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0,
    );

    for (let index = 0; index < sorted.length - 1; index += 1) {
      const current = sorted[index];
      const next = sorted[index + 1];
      if (current.sender === "user" && next.sender === "ai") {
        const diff = new Date(next.created_at).getTime() - new Date(current.created_at).getTime();
        if (diff > 0 && diff < 10 * 60 * 1000) {
          diffs.push(diff);
        }
      }
    }
  });

  if (diffs.length === 0) {
    return 0;
  }
  const total = diffs.reduce((sum, item) => sum + item, 0);
  return Math.round(total / diffs.length);
}

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`analytics:enterprise:${scope.companyId}`, 120, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const dayStart = startOfDay(new Date()).toISOString();

  const [agentsResult, conversationsResult, subscriptionsResult, usageResult, integrationsResult, channelsResult] = await Promise.all([
    supabaseServer
      .from("ai_agents")
      .select("id, display_name")
      .eq("company_id", scope.companyId)
      .eq("is_active", true)
      .eq("status", "online"),
    supabaseServer
      .from("conversations")
      .select("employee_id, platform, sender, customer_identifier, message, created_at")
      .eq("company_id", scope.companyId)
      .gte("created_at", dayStart)
      .order("created_at", { ascending: false }),
    supabaseServer
      .from("subscriptions")
      .select("amount_paid, status, created_at")
      .eq("company_id", scope.companyId),
    supabaseServer
      .from("ai_usage_logs")
      .select("estimated_cost_usd, created_at, metadata")
      .eq("company_id", scope.companyId)
      .gte("created_at", dayStart),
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

  if (agentsResult.error) {
    return fail("Failed to fetch active agents.", 500, agentsResult.error.message);
  }
  if (conversationsResult.error) {
    return fail("Failed to fetch conversation analytics.", 500, conversationsResult.error.message);
  }
  if (subscriptionsResult.error) {
    return fail("Failed to fetch subscription analytics.", 500, subscriptionsResult.error.message);
  }
  if (usageResult.error) {
    return fail("Failed to fetch AI usage analytics.", 500, usageResult.error.message);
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

  const conversations = ((conversationsResult.data ?? []) as ConversationRow[]).filter((row) => {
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
  });
  const usersToday = conversations.filter((item) => item.sender === "user");
  const uniqueLeads = new Set(usersToday.map((item) => item.customer_identifier));

  const aiToday = conversations.filter((item) => item.sender === "ai");
  const conversionRate = uniqueLeads.size === 0 ? 0 : (aiToday.length / uniqueLeads.size) * 100;

  const channelMap = new Map<string, number>();
  conversations.forEach((row) => {
    channelMap.set(row.platform, (channelMap.get(row.platform) ?? 0) + 1);
  });

  const agentNameMap = new Map<string, string>();
  (agentsResult.data ?? []).forEach((agent) => {
    agentNameMap.set(agent.id, agent.display_name);
  });

  const messagesPerAgentMap = new Map<string, number>();
  conversations.forEach((row) => {
    if (!row.employee_id) {
      return;
    }
    const key = agentNameMap.get(row.employee_id) ?? row.employee_id;
    messagesPerAgentMap.set(key, (messagesPerAgentMap.get(key) ?? 0) + 1);
  });

  const totalRevenue = (subscriptionsResult.data ?? [])
    .filter((item) => item.status === "active")
    .reduce((sum, item) => sum + Number(item.amount_paid ?? 0), 0);

  const aiCostToday = ((usageResult.data ?? []) as UsageRow[])
    .filter((item) => {
      const metadata = item.metadata ?? {};
      const route = typeof metadata.route === "string" ? metadata.route : "";
      const platform = typeof metadata.platform === "string" ? metadata.platform : "";
      if (!activePlatforms.has(platform)) {
        return false;
      }
      return route === "/api/ai/stream" || route === "/api/ai/message";
    })
    .reduce((sum, item) => sum + Number(item.estimated_cost_usd ?? 0), 0);

  return ok({
    activeAgents: (agentsResult.data ?? []).length,
    leadsToday: uniqueLeads.size,
    conversationsToday: conversations.length,
    conversionRate: Number(conversionRate.toFixed(2)),
    avgResponseTimeMs: calculateAvgResponseTime(conversations),
    channelPerformance: Array.from(channelMap.entries()).map(([platform, count]) => ({ platform, count })),
    messagesPerAgent: Array.from(messagesPerAgentMap.entries()).map(([agent, count]) => ({ agent, count })),
    totalRevenue,
    aiCostToday: Number(aiCostToday.toFixed(6)),
  });
}
