import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { addInboxMessage, listConversationMessages, markConversationRead } from "@/lib/universal-inbox";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { EmployeeRole } from "@/lib/types";

type SendMessagePayload = {
  conversationId?: string;
  content?: string;
  direction?: "incoming" | "outgoing" | "system";
  senderType?: "customer" | "ai" | "human" | "system";
  senderId?: string | null;
  messageExternalId?: string | null;
};

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const url = new URL(request.url);
  const conversationId = url.searchParams.get("conversationId")?.trim();
  const markRead = url.searchParams.get("markRead") === "1";
  if (!conversationId) {
    return fail("conversationId is required.", 400);
  }

  const conversation = await supabaseServer
    .from("inbox_conversations")
    .select("id")
    .eq("company_id", scope.companyId)
    .eq("id", conversationId)
    .maybeSingle();

  if (conversation.error || !conversation.data?.id) {
    return fail("Conversation not found.", 404, conversation.error?.message);
  }

  const messages = await listConversationMessages({
    companyId: scope.companyId,
    conversationId,
    limit: 1000,
  });

  if (markRead) {
    await markConversationRead(scope.companyId, conversationId);
  }

  return ok(messages);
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

  const limiter = checkRateLimit(`inbox:messages:send:${scope.companyId}`, 300, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json().catch(() => ({}))) as SendMessagePayload;
  const conversationId = body.conversationId?.trim();
  const content = body.content?.trim();
  if (!conversationId || !content) {
    return fail("conversationId and content are required.", 400);
  }

  const direction = body.direction ?? "outgoing";
  const senderType = body.senderType ?? "human";

  const convo = await supabaseServer
    .from("inbox_conversations")
    .select(`
      id,
      channel,
      ai_mode,
      assigned_ai_employee,
      contact_id,
      crm_contacts ( id, phone, email, metadata ),
      ai_agents ( id, role_key )
    `)
    .eq("company_id", scope.companyId)
    .eq("id", conversationId)
    .maybeSingle();

  if (convo.error || !convo.data?.id) {
    return fail("Conversation not found.", 404, convo.error?.message);
  }

  const contact = Array.isArray(convo.data.crm_contacts) ? convo.data.crm_contacts[0] : convo.data.crm_contacts;
  const agent = Array.isArray(convo.data.ai_agents) ? convo.data.ai_agents[0] : convo.data.ai_agents;
  const contactMetadata =
    contact && typeof contact.metadata === "object" && contact.metadata
      ? (contact.metadata as Record<string, unknown>)
      : {};

  const customerIdentifier =
    (typeof contactMetadata.customerIdentifier === "string" && contactMetadata.customerIdentifier) ||
    contact?.phone ||
    contact?.email ||
    null;

  if (direction === "incoming" && senderType === "customer" && convo.data.ai_mode === "active" && customerIdentifier) {
    const roleCandidate = typeof agent?.role_key === "string" ? agent.role_key : "support";
    const role: EmployeeRole = roleCandidate === "sales" || roleCandidate === "hr" ? roleCandidate : "support";

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://wellstreakai.com";
    const aiResponse = await fetch(`${appUrl}/api/ai/message`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-company-id": scope.companyId,
        "x-user-id": scope.userId ?? "",
      },
      body: JSON.stringify({
        platform: convo.data.channel,
        employeeRole: role,
        customerIdentifier,
        message: content,
      }),
    });

    if (!aiResponse.ok) {
      const text = await aiResponse.text().catch(() => "");
      return fail("Failed to process AI inbox response.", 500, text);
    }

    const payload = (await aiResponse.json().catch(() => null)) as
      | { data?: { response?: string } }
      | null;
    const responseText = payload?.data?.response ?? "Message processed.";
    return ok({
      deliveredBy: "ai",
      response: responseText,
    });
  }

  const messageId = await addInboxMessage({
    companyId: scope.companyId,
    conversationId,
    contactId: convo.data.contact_id ?? null,
    channel: convo.data.channel,
    direction,
    senderType,
    senderId: body.senderId ?? scope.userId ?? null,
    content,
    messageExternalId: body.messageExternalId ?? null,
    metadata: {},
  });

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "inbox_message_created",
    resource: "inbox_messages",
    details: {
      conversationId,
      direction,
      senderType,
      messageId,
    },
  });

  return ok({
    messageId,
    deliveredBy: senderType,
  });
}

