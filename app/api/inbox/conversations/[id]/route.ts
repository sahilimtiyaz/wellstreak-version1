import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type UpdateConversationPayload = {
  status?: "open" | "pending" | "resolved" | "closed";
  aiMode?: "active" | "paused" | "human_takeover";
  assignedAiEmployeeId?: string | null;
  escalatedToHuman?: boolean;
};

export async function GET(request: Request, context: RouteContext) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  const { id } = await context.params;

  const conversation = await supabaseServer
    .from("inbox_conversations")
    .select(`
      id,
      contact_id,
      channel,
      assigned_ai_employee,
      status,
      ai_mode,
      escalated_to_human,
      unread_count,
      last_message,
      last_message_at,
      created_at,
      updated_at,
      crm_contacts ( id, name, phone, email, tags, lead_score, purchase_intent, notes, metadata ),
      ai_agents ( id, display_name, role_label, status )
    `)
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .maybeSingle();

  if (conversation.error) {
    return fail("Failed to fetch conversation details.", 500, conversation.error.message);
  }
  if (!conversation.data) {
    return fail("Conversation not found.", 404);
  }

  const contact = Array.isArray(conversation.data.crm_contacts)
    ? conversation.data.crm_contacts[0]
    : conversation.data.crm_contacts;
  const agent = Array.isArray(conversation.data.ai_agents)
    ? conversation.data.ai_agents[0]
    : conversation.data.ai_agents;

  return ok({
    id: conversation.data.id,
    channel: conversation.data.channel,
    status: conversation.data.status,
    aiMode: conversation.data.ai_mode,
    escalatedToHuman: conversation.data.escalated_to_human,
    unreadCount: conversation.data.unread_count,
    lastMessage: conversation.data.last_message,
    lastMessageAt: conversation.data.last_message_at,
    createdAt: conversation.data.created_at,
    updatedAt: conversation.data.updated_at,
    contact,
    assignedAiEmployee: agent,
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  const { id } = await context.params;

  const limiter = checkRateLimit(`inbox:conversation:update:${scope.companyId}`, 200, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json().catch(() => ({}))) as UpdateConversationPayload;
  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (body.status) {
    updatePayload.status = body.status;
  }
  if (body.aiMode) {
    updatePayload.ai_mode = body.aiMode;
  }
  if (typeof body.escalatedToHuman === "boolean") {
    updatePayload.escalated_to_human = body.escalatedToHuman;
  }
  if (Object.prototype.hasOwnProperty.call(body, "assignedAiEmployeeId")) {
    updatePayload.assigned_ai_employee = body.assignedAiEmployeeId ?? null;
  }

  const result = await supabaseServer
    .from("inbox_conversations")
    .update(updatePayload)
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .select("id, status, ai_mode, assigned_ai_employee, escalated_to_human, updated_at")
    .maybeSingle();

  if (result.error) {
    return fail("Failed to update conversation controls.", 500, result.error.message);
  }
  if (!result.data) {
    return fail("Conversation not found.", 404);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "inbox_conversation_updated",
    resource: "inbox_conversations",
    details: {
      conversationId: id,
      updatePayload,
    },
  });

  return ok({
    id: result.data.id,
    status: result.data.status,
    aiMode: result.data.ai_mode,
    assignedAiEmployeeId: result.data.assigned_ai_employee,
    escalatedToHuman: result.data.escalated_to_human,
    updatedAt: result.data.updated_at,
  });
}

