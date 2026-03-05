import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest } from "@/lib/security";
import { getOrCreateContact, getOrCreateInboxConversation } from "@/lib/universal-inbox";
import { supabaseServer } from "@/lib/supabase-server";
import type { IntegrationPlatform } from "@/lib/types";

type CreateConversationPayload = {
  channel?: IntegrationPlatform;
  contactId?: string;
  customerIdentifier?: string;
  assignedAiEmployeeId?: string | null;
};

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`inbox:conversations:${scope.companyId}`, 240, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const url = new URL(request.url);
  const status = (url.searchParams.get("status") ?? "").trim().toLowerCase();
  const channel = (url.searchParams.get("channel") ?? "").trim().toLowerCase();
  const search = (url.searchParams.get("search") ?? "").trim().toLowerCase();

  let query = supabaseServer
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
      crm_contacts (
        id,
        name,
        phone,
        email,
        tags,
        lead_score,
        purchase_intent,
        last_seen
      ),
      ai_agents (
        id,
        display_name,
        role_label
      )
    `)
    .eq("company_id", scope.companyId)
    .order("updated_at", { ascending: false })
    .limit(300);

  if (status) {
    query = query.eq("status", status);
  }
  if (channel) {
    query = query.eq("channel", channel);
  }

  const { data, error } = await query;
  if (error) {
    return fail("Failed to fetch inbox conversations.", 500, error.message);
  }

  const normalized = (data ?? [])
    .map((row) => {
      const contact = Array.isArray(row.crm_contacts) ? row.crm_contacts[0] : row.crm_contacts;
      const agent = Array.isArray(row.ai_agents) ? row.ai_agents[0] : row.ai_agents;
      return {
        id: row.id,
        channel: row.channel,
        status: row.status,
        aiMode: row.ai_mode,
        escalatedToHuman: row.escalated_to_human,
        unreadCount: row.unread_count,
        lastMessage: row.last_message,
        lastMessageAt: row.last_message_at,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        contact: contact
          ? {
              id: contact.id,
              name: contact.name,
              phone: contact.phone,
              email: contact.email,
              tags: contact.tags ?? [],
              leadScore: Number(contact.lead_score ?? 0),
              purchaseIntent: contact.purchase_intent ?? "unknown",
              lastSeen: contact.last_seen,
            }
          : null,
        assignedAiEmployee: agent
          ? {
              id: agent.id,
              displayName: agent.display_name,
              roleLabel: agent.role_label,
            }
          : null,
      };
    })
    .filter((row) => {
      if (!search) {
        return true;
      }
      const haystack = `${row.lastMessage ?? ""} ${row.contact?.name ?? ""} ${row.contact?.phone ?? ""} ${row.contact?.email ?? ""}`.toLowerCase();
      return haystack.includes(search);
    });

  return ok(normalized);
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

  const body = (await request.json().catch(() => ({}))) as CreateConversationPayload;
  if (!body.channel) {
    return fail("channel is required.", 400);
  }

  let contactId = body.contactId?.trim() ?? "";
  if (!contactId) {
    const customerIdentifier = body.customerIdentifier?.trim();
    if (!customerIdentifier) {
      return fail("contactId or customerIdentifier is required.", 400);
    }
    contactId = await getOrCreateContact({
      companyId: scope.companyId,
      customerIdentifier,
      channel: body.channel,
    });
  }

  const conversation = await getOrCreateInboxConversation({
    companyId: scope.companyId,
    contactId,
    channel: body.channel,
    assignedAiEmployeeId: body.assignedAiEmployeeId ?? null,
  });

  return ok({
    conversationId: conversation.id,
    aiMode: conversation.ai_mode,
    assignedAiEmployeeId: conversation.assigned_ai_employee,
  });
}

