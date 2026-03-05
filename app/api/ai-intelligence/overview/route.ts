import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type MetricRow = {
  id: string;
  ai_agent_id: string | null;
  conversations_handled: number | null;
  resolution_rate: number | null;
  escalations: number | null;
  satisfaction_score: number | null;
  response_time_ms: number | null;
  performance_score: number | null;
  period_start: string;
  period_end: string;
  updated_at: string;
};

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`ai-intelligence:overview:${scope.companyId}`, 160, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const [agentsResult, metricsResult, suggestionsResult, learningEventsResult, feedbackResult] = await Promise.all([
    supabaseServer
      .from("ai_agents")
      .select("id,display_name,role_key,role_label,status,is_active,updated_at")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false }),
    supabaseServer
      .from("employee_performance_metrics")
      .select("id,ai_agent_id,conversations_handled,resolution_rate,escalations,satisfaction_score,response_time_ms,performance_score,period_start,period_end,updated_at")
      .eq("company_id", scope.companyId)
      .order("period_end", { ascending: false })
      .limit(1200),
    supabaseServer
      .from("ai_improvement_suggestions")
      .select("id,ai_agent_id,title,observation,suggested_update,status,metadata,created_at,updated_at,applied_at")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false })
      .limit(300),
    supabaseServer
      .from("ai_learning_events")
      .select("id,ai_agent_id,event_type,signal_strength,summary,created_at")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false })
      .limit(500),
    supabaseServer
      .from("conversation_feedback")
      .select("rating,created_at")
      .eq("company_id", scope.companyId)
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  if (agentsResult.error) {
    return fail("Failed to fetch AI agents.", 500, agentsResult.error.message);
  }
  if (metricsResult.error) {
    return fail("Failed to fetch employee performance metrics.", 500, metricsResult.error.message);
  }
  if (suggestionsResult.error) {
    return fail("Failed to fetch AI suggestions.", 500, suggestionsResult.error.message);
  }
  if (learningEventsResult.error) {
    return fail("Failed to fetch AI learning events.", 500, learningEventsResult.error.message);
  }
  if (feedbackResult.error) {
    return fail("Failed to fetch conversation feedback.", 500, feedbackResult.error.message);
  }

  const agents = agentsResult.data ?? [];
  const metrics = (metricsResult.data ?? []) as MetricRow[];
  const suggestions = suggestionsResult.data ?? [];
  const learningEvents = learningEventsResult.data ?? [];
  const feedbackRows = feedbackResult.data ?? [];

  const latestMetricByAgent = new Map<string, MetricRow>();
  metrics.forEach((row) => {
    if (!row.ai_agent_id) {
      return;
    }
    if (!latestMetricByAgent.has(row.ai_agent_id)) {
      latestMetricByAgent.set(row.ai_agent_id, row);
    }
  });

  const performanceTable = agents.map((agent) => {
    const metric = latestMetricByAgent.get(agent.id);
    return {
      agentId: agent.id,
      employeeName: agent.display_name,
      role: agent.role_label ?? agent.role_key,
      status: agent.status,
      conversationsHandled: Number(metric?.conversations_handled ?? 0),
      resolutionRate: Number(metric?.resolution_rate ?? 0),
      escalations: Number(metric?.escalations ?? 0),
      customerSatisfactionScore: Number(metric?.satisfaction_score ?? 0),
      responseTimeMs: Number(metric?.response_time_ms ?? 0),
      performanceScore: Number(metric?.performance_score ?? 0),
      learningUpdates:
        suggestions.filter((item) => item.ai_agent_id === agent.id && item.status === "pending").length,
      metricPeriodStart: metric?.period_start ?? null,
      metricPeriodEnd: metric?.period_end ?? null,
      updatedAt: metric?.updated_at ?? agent.updated_at,
    };
  });

  const totalConversations = performanceTable.reduce((sum, row) => sum + row.conversationsHandled, 0);
  const totalEscalations = performanceTable.reduce((sum, row) => sum + row.escalations, 0);
  const avgResolution =
    performanceTable.length > 0
      ? Number(
          (
            performanceTable.reduce((sum, row) => sum + row.resolutionRate, 0) /
            Math.max(performanceTable.length, 1)
          ).toFixed(2),
        )
      : 0;
  const avgSatisfaction =
    performanceTable.length > 0
      ? Number(
          (
            performanceTable.reduce((sum, row) => sum + row.customerSatisfactionScore, 0) /
            Math.max(performanceTable.length, 1)
          ).toFixed(2),
        )
      : 0;
  const avgPerformanceScore =
    performanceTable.length > 0
      ? Number(
          (
            performanceTable.reduce((sum, row) => sum + row.performanceScore, 0) /
            Math.max(performanceTable.length, 1)
          ).toFixed(2),
        )
      : 0;

  const learningSignals = Array.from(
    learningEvents
      .reduce((acc, row) => {
        const key = row.event_type ?? "unknown";
        const current = acc.get(key) ?? { eventType: key, count: 0, avgSignal: 0 };
        const nextCount = current.count + 1;
        const signal = Number(row.signal_strength ?? 0);
        current.avgSignal = Number(((current.avgSignal * current.count + signal) / nextCount).toFixed(2));
        current.count = nextCount;
        acc.set(key, current);
        return acc;
      }, new Map<string, { eventType: string; count: number; avgSignal: number }>())
      .values(),
  ).sort((a, b) => b.count - a.count);

  const helpfulCount = feedbackRows.filter((item) => item.rating === 1).length;
  const notHelpfulCount = feedbackRows.filter((item) => item.rating === -1).length;
  const feedbackTotal = helpfulCount + notHelpfulCount;
  const feedbackHealth = feedbackTotal > 0 ? Number(((helpfulCount / feedbackTotal) * 100).toFixed(2)) : 0;

  return ok({
    summary: {
      activeEmployees: agents.filter((agent) => agent.is_active && agent.status === "online").length,
      totalConversations,
      totalEscalations,
      avgResolutionRate: avgResolution,
      avgSatisfactionScore: avgSatisfaction,
      avgPerformanceScore,
      pendingSuggestions: suggestions.filter((item) => item.status === "pending").length,
      feedbackHealth,
    },
    performanceTable,
    suggestions: suggestions.map((item) => ({
      id: item.id,
      agentId: item.ai_agent_id,
      title: item.title,
      observation: item.observation,
      suggestedUpdate: item.suggested_update,
      status: item.status,
      metadata: item.metadata && typeof item.metadata === "object" ? (item.metadata as Record<string, unknown>) : {},
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      appliedAt: item.applied_at,
    })),
    learningSignals,
    feedback: {
      helpful: helpfulCount,
      notHelpful: notHelpfulCount,
      total: feedbackTotal,
    },
  });
}
