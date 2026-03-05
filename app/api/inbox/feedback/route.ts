import { calculatePerformanceScore } from "@/lib/business-os-intelligence";
import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type FeedbackPayload = {
  conversationId?: string;
  messageId?: string | null;
  rating?: 1 | -1;
  feedbackText?: string;
};

function resolveFeedbackScore(rating: 1 | -1) {
  return rating === 1 ? 100 : 20;
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`inbox:feedback:${scope.companyId}`, 120, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json().catch(() => ({}))) as FeedbackPayload;
  const conversationId = body.conversationId?.trim();
  const rating = body.rating;
  if (!conversationId || (rating !== 1 && rating !== -1)) {
    return fail("conversationId and rating (+1 or -1) are required.", 400);
  }

  const conversation = await supabaseServer
    .from("inbox_conversations")
    .select("id, contact_id, assigned_ai_employee")
    .eq("company_id", scope.companyId)
    .eq("id", conversationId)
    .maybeSingle();

  if (conversation.error) {
    return fail("Failed to validate conversation.", 500, conversation.error.message);
  }
  if (!conversation.data) {
    return fail("Conversation not found.", 404);
  }

  const insert = await supabaseServer
    .from("conversation_feedback")
    .insert({
      company_id: scope.companyId,
      conversation_id: conversationId,
      message_id: body.messageId ?? null,
      contact_id: conversation.data.contact_id ?? null,
      rating,
      feedback_text: typeof body.feedbackText === "string" ? body.feedbackText.trim().slice(0, 2000) : null,
      created_by: scope.userId ?? null,
      created_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (insert.error || !insert.data?.id) {
    return fail("Failed to save feedback.", 500, insert.error?.message);
  }

  if (conversation.data.assigned_ai_employee) {
    const day = new Date().toISOString().slice(0, 10);
    const existing = await supabaseServer
      .from("employee_performance_metrics")
      .select("id, conversations_handled, resolution_rate, escalations, satisfaction_score, response_time_ms, performance_score, metadata")
      .eq("company_id", scope.companyId)
      .eq("ai_agent_id", conversation.data.assigned_ai_employee)
      .eq("period_start", day)
      .eq("period_end", day)
      .maybeSingle();

    const feedbackScore = resolveFeedbackScore(rating);

    if (!existing.data) {
      const metadata = {
        feedbackCount: 1,
      };
      const performanceScore = calculatePerformanceScore({
        conversationsHandled: 0,
        resolutionRate: 80,
        escalations: 0,
        satisfactionScore: feedbackScore,
        responseTimeMs: 1500,
      });

      await supabaseServer.from("employee_performance_metrics").insert({
        company_id: scope.companyId,
        ai_agent_id: conversation.data.assigned_ai_employee,
        period_start: day,
        period_end: day,
        conversations_handled: 0,
        resolution_rate: 80,
        escalations: 0,
        satisfaction_score: feedbackScore,
        response_time_ms: 1500,
        performance_score: performanceScore,
        metadata,
        updated_at: new Date().toISOString(),
      });
    } else {
      const metadata =
        existing.data.metadata && typeof existing.data.metadata === "object"
          ? (existing.data.metadata as Record<string, unknown>)
          : {};
      const previousCount = typeof metadata.feedbackCount === "number" ? metadata.feedbackCount : 0;
      const nextCount = previousCount + 1;
      const previousScore = Number(existing.data.satisfaction_score ?? 0);
      const nextSatisfaction = Number(
        ((previousScore * previousCount + feedbackScore) / Math.max(nextCount, 1)).toFixed(2),
      );

      const performanceScore = calculatePerformanceScore({
        conversationsHandled: Number(existing.data.conversations_handled ?? 0),
        resolutionRate: Number(existing.data.resolution_rate ?? 0),
        escalations: Number(existing.data.escalations ?? 0),
        satisfactionScore: nextSatisfaction,
        responseTimeMs: Number(existing.data.response_time_ms ?? 0),
      });

      await supabaseServer
        .from("employee_performance_metrics")
        .update({
          satisfaction_score: nextSatisfaction,
          performance_score: performanceScore,
          metadata: {
            ...metadata,
            feedbackCount: nextCount,
          },
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.data.id);
    }
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "conversation_feedback_created",
    resource: "conversation_feedback",
    details: {
      conversationId,
      feedbackId: insert.data.id,
      rating,
    },
  });

  return ok({
    feedbackId: insert.data.id,
    saved: true,
  });
}

