import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type UpdateContactPayload = {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  tags?: string[];
  notes?: string | null;
  leadScore?: number;
  purchaseIntent?: "unknown" | "low" | "medium" | "high";
};

function sanitizeTags(tags: unknown) {
  if (!Array.isArray(tags)) {
    return [];
  }
  return Array.from(
    new Set(
      tags
        .map((tag) => (typeof tag === "string" ? tag.trim().toLowerCase() : ""))
        .filter(Boolean)
        .slice(0, 20),
    ),
  );
}

export async function GET(request: Request, context: RouteContext) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  const { id } = await context.params;

  const contact = await supabaseServer
    .from("crm_contacts")
    .select("id,name,phone,email,channel_origin,tags,lead_score,purchase_intent,first_seen,last_seen,notes,metadata,created_at,updated_at")
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .maybeSingle();

  if (contact.error) {
    return fail("Failed to fetch contact profile.", 500, contact.error.message);
  }
  if (!contact.data) {
    return fail("Contact not found.", 404);
  }

  const conversations = await supabaseServer
    .from("inbox_conversations")
    .select("id,channel,status,ai_mode,escalated_to_human,last_message,last_message_at,updated_at")
    .eq("company_id", scope.companyId)
    .eq("contact_id", id)
    .order("updated_at", { ascending: false })
    .limit(50);

  const conversationIds = (conversations.data ?? []).map((row) => row.id as string);
  const messages =
    conversationIds.length > 0
      ? await supabaseServer
          .from("inbox_messages")
          .select("id,conversation_id,direction,sender_type,content,content_ciphertext,created_at")
          .eq("company_id", scope.companyId)
          .in("conversation_id", conversationIds)
          .order("created_at", { ascending: false })
          .limit(300)
      : { data: [], error: null };

  if (messages.error) {
    return fail("Failed to fetch contact messages.", 500, messages.error.message);
  }

  return ok({
    id: contact.data.id,
    name: contact.data.name ?? "Unknown Contact",
    phone: contact.data.phone,
    email: contact.data.email,
    channelOrigin: contact.data.channel_origin,
    tags: Array.isArray(contact.data.tags) ? contact.data.tags : [],
    leadScore: Number(contact.data.lead_score ?? 0),
    purchaseIntent: contact.data.purchase_intent ?? "unknown",
    notes: contact.data.notes ?? "",
    firstSeen: contact.data.first_seen,
    lastSeen: contact.data.last_seen,
    metadata:
      contact.data.metadata && typeof contact.data.metadata === "object" ? (contact.data.metadata as Record<string, unknown>) : {},
    createdAt: contact.data.created_at,
    updatedAt: contact.data.updated_at,
    conversations: (conversations.data ?? []).map((row) => ({
      id: row.id,
      channel: row.channel,
      status: row.status,
      aiMode: row.ai_mode,
      escalatedToHuman: row.escalated_to_human,
      lastMessage: row.last_message,
      lastMessageAt: row.last_message_at,
      updatedAt: row.updated_at,
    })),
    recentMessages: (messages.data ?? []).map((row) => ({
      id: row.id,
      conversationId: row.conversation_id,
      direction: row.direction,
      senderType: row.sender_type,
      content: row.content ?? row.content_ciphertext ?? "",
      createdAt: row.created_at,
    })),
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

  const limiter = checkRateLimit(`contacts:update:${scope.companyId}`, 200, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json().catch(() => ({}))) as UpdateContactPayload;
  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (Object.prototype.hasOwnProperty.call(body, "name")) {
    updatePayload.name = typeof body.name === "string" ? body.name.trim().slice(0, 160) : null;
  }
  if (Object.prototype.hasOwnProperty.call(body, "phone")) {
    updatePayload.phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 64) : null;
  }
  if (Object.prototype.hasOwnProperty.call(body, "email")) {
    updatePayload.email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 160) : null;
  }
  if (Object.prototype.hasOwnProperty.call(body, "tags")) {
    updatePayload.tags = sanitizeTags(body.tags);
  }
  if (Object.prototype.hasOwnProperty.call(body, "notes")) {
    updatePayload.notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 4000) : null;
  }
  if (typeof body.leadScore === "number") {
    updatePayload.lead_score = Math.min(100, Math.max(0, Math.round(body.leadScore)));
  }
  if (body.purchaseIntent && ["unknown", "low", "medium", "high"].includes(body.purchaseIntent)) {
    updatePayload.purchase_intent = body.purchaseIntent;
  }

  const updated = await supabaseServer
    .from("crm_contacts")
    .update(updatePayload)
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .select("id,name,phone,email,tags,lead_score,purchase_intent,notes,updated_at")
    .maybeSingle();

  if (updated.error) {
    return fail("Failed to update contact.", 500, updated.error.message);
  }
  if (!updated.data) {
    return fail("Contact not found.", 404);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "contact_updated",
    resource: "crm_contacts",
    details: {
      contactId: id,
      fields: Object.keys(updatePayload),
    },
  });

  return ok({
    id: updated.data.id,
    name: updated.data.name,
    phone: updated.data.phone,
    email: updated.data.email,
    tags: Array.isArray(updated.data.tags) ? updated.data.tags : [],
    leadScore: Number(updated.data.lead_score ?? 0),
    purchaseIntent: updated.data.purchase_intent ?? "unknown",
    notes: updated.data.notes ?? "",
    updatedAt: updated.data.updated_at,
  });
}

