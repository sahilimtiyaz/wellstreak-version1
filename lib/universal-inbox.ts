import { analyzeInboundMessage, calculatePerformanceScore, type PurchaseIntent } from "@/lib/business-os-intelligence";
import { decryptSecret, encryptSecret } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { IntegrationPlatform } from "@/lib/types";

type ContactRow = {
  id: string;
  tags: string[] | null;
  lead_score: number | null;
  purchase_intent: PurchaseIntent | null;
  name: string | null;
  phone: string | null;
  email: string | null;
  metadata: Record<string, unknown> | null;
};

type ConversationRow = {
  id: string;
  ai_mode: "active" | "paused" | "human_takeover";
  assigned_ai_employee: string | null;
};

function nowIso() {
  return new Date().toISOString();
}

function unique(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function normalizePhoneLike(value: string) {
  const digits = value.replace(/[^\d+]/g, "");
  return digits || null;
}

function detectContactShape(identifier: string) {
  const trimmed = identifier.trim();
  if (trimmed.includes("@")) {
    return { email: trimmed.toLowerCase(), phone: null, name: trimmed.split("@")[0] };
  }
  const phone = normalizePhoneLike(trimmed);
  return { email: null, phone, name: phone ? `Lead ${phone.slice(-4)}` : trimmed };
}

function decodeMessageContent(row: { content: string | null; content_ciphertext: string | null }) {
  if (row.content && row.content.trim()) {
    return row.content;
  }
  if (row.content_ciphertext) {
    return decryptSecret(row.content_ciphertext);
  }
  return "";
}

function encodeMessageContent(content: string) {
  const encrypted = encryptSecret(content);
  const wasEncrypted = encrypted !== content && encrypted.includes(":");
  return wasEncrypted
    ? {
        content: null as string | null,
        content_ciphertext: encrypted,
      }
    : {
        content,
        content_ciphertext: null as string | null,
      };
}

async function findContact(companyId: string, identifier: string) {
  const shape = detectContactShape(identifier);
  if (shape.email) {
    const byEmail = await supabaseServer
      .from("crm_contacts")
      .select("id,tags,lead_score,purchase_intent,name,phone,email,metadata")
      .eq("company_id", companyId)
      .eq("email", shape.email)
      .limit(1)
      .maybeSingle();
    if (byEmail.data) {
      return byEmail.data as ContactRow;
    }
  }

  if (shape.phone) {
    const byPhone = await supabaseServer
      .from("crm_contacts")
      .select("id,tags,lead_score,purchase_intent,name,phone,email,metadata")
      .eq("company_id", companyId)
      .eq("phone", shape.phone)
      .limit(1)
      .maybeSingle();
    if (byPhone.data) {
      return byPhone.data as ContactRow;
    }
  }

  const byIdentifier = await supabaseServer
    .from("crm_contacts")
    .select("id,tags,lead_score,purchase_intent,name,phone,email,metadata")
    .eq("company_id", companyId)
    .contains("metadata", { customerIdentifier: identifier })
    .limit(1)
    .maybeSingle();

  return (byIdentifier.data as ContactRow | null) ?? null;
}

export async function getOrCreateContact(params: {
  companyId: string;
  customerIdentifier: string;
  channel: IntegrationPlatform;
  nameHint?: string | null;
}) {
  const existing = await findContact(params.companyId, params.customerIdentifier);
  const shape = detectContactShape(params.customerIdentifier);

  if (existing) {
    await supabaseServer
      .from("crm_contacts")
      .update({
        last_seen: nowIso(),
        channel_origin: params.channel,
        updated_at: nowIso(),
      })
      .eq("id", existing.id);

    return existing.id;
  }

  const inserted = await supabaseServer
    .from("crm_contacts")
    .insert({
      company_id: params.companyId,
      name: params.nameHint ?? shape.name ?? "Unknown Contact",
      phone: shape.phone,
      email: shape.email,
      channel_origin: params.channel,
      first_seen: nowIso(),
      last_seen: nowIso(),
      metadata: {
        customerIdentifier: params.customerIdentifier,
      },
    })
    .select("id")
    .single();

  if (inserted.error || !inserted.data?.id) {
    throw new Error(inserted.error?.message ?? "Failed to create contact.");
  }

  return inserted.data.id as string;
}

export async function getOrCreateChannelAccount(params: {
  companyId: string;
  platform: IntegrationPlatform;
  externalAccountId?: string | null;
  accountName?: string | null;
}) {
  if (!params.externalAccountId) {
    return null;
  }

  const existing = await supabaseServer
    .from("channel_accounts")
    .select("id")
    .eq("company_id", params.companyId)
    .eq("platform", params.platform)
    .eq("external_account_id", params.externalAccountId)
    .limit(1)
    .maybeSingle();

  if (existing.data?.id) {
    return existing.data.id as string;
  }

  const inserted = await supabaseServer
    .from("channel_accounts")
    .insert({
      company_id: params.companyId,
      platform: params.platform,
      external_account_id: params.externalAccountId,
      account_name: params.accountName ?? null,
      is_active: true,
      updated_at: nowIso(),
    })
    .select("id")
    .single();

  if (inserted.error || !inserted.data?.id) {
    return null;
  }

  return inserted.data.id as string;
}

export async function getOrCreateInboxConversation(params: {
  companyId: string;
  contactId: string;
  channel: IntegrationPlatform;
  assignedAiEmployeeId?: string | null;
  channelAccountId?: string | null;
}) {
  const existing = await supabaseServer
    .from("inbox_conversations")
    .select("id, ai_mode, assigned_ai_employee")
    .eq("company_id", params.companyId)
    .eq("contact_id", params.contactId)
    .eq("channel", params.channel)
    .in("status", ["open", "pending"])
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing.data?.id) {
    const nextAssigned = params.assignedAiEmployeeId ?? existing.data.assigned_ai_employee ?? null;
    if (
      nextAssigned !== existing.data.assigned_ai_employee ||
      params.channelAccountId
    ) {
      await supabaseServer
        .from("inbox_conversations")
        .update({
          assigned_ai_employee: nextAssigned,
          channel_account_id: params.channelAccountId ?? null,
          updated_at: nowIso(),
        })
        .eq("id", existing.data.id);
    }
    return existing.data as ConversationRow;
  }

  const inserted = await supabaseServer
    .from("inbox_conversations")
    .insert({
      company_id: params.companyId,
      contact_id: params.contactId,
      channel: params.channel,
      channel_account_id: params.channelAccountId ?? null,
      assigned_ai_employee: params.assignedAiEmployeeId ?? null,
      status: "open",
      ai_mode: "active",
      unread_count: 0,
      created_at: nowIso(),
      updated_at: nowIso(),
    })
    .select("id, ai_mode, assigned_ai_employee")
    .single();

  if (inserted.error || !inserted.data?.id) {
    throw new Error(inserted.error?.message ?? "Failed to create inbox conversation.");
  }

  return inserted.data as ConversationRow;
}

async function updateContactIntelligence(params: {
  companyId: string;
  contactId: string;
  message: string;
}) {
  const existing = await supabaseServer
    .from("crm_contacts")
    .select("id,tags,lead_score,purchase_intent")
    .eq("company_id", params.companyId)
    .eq("id", params.contactId)
    .limit(1)
    .maybeSingle();

  if (!existing.data) {
    return {
      shouldEscalate: false,
      learningCandidates: [],
    };
  }

  const currentTags = Array.isArray(existing.data.tags) ? existing.data.tags : [];
  const currentLeadScore = Number(existing.data.lead_score ?? 0);
  const analysis = analyzeInboundMessage({
    message: params.message,
    existingLeadScore: currentLeadScore,
  });

  await supabaseServer
    .from("crm_contacts")
    .update({
      tags: unique([...currentTags, ...analysis.tags]),
      lead_score: analysis.leadScore,
      purchase_intent: analysis.purchaseIntent,
      last_seen: nowIso(),
      updated_at: nowIso(),
    })
    .eq("id", params.contactId);

  return analysis;
}

async function pushLearningInsights(params: {
  companyId: string;
  aiAgentId: string | null;
  conversationId: string;
  learningCandidates: Array<{
    eventType: string;
    signalStrength: number;
    summary: string;
    suggestionTitle?: string;
    suggestionUpdate?: string;
  }>;
}) {
  if (params.learningCandidates.length === 0) {
    return;
  }

  for (const candidate of params.learningCandidates) {
    const eventInsert = await supabaseServer
      .from("ai_learning_events")
      .insert({
        company_id: params.companyId,
        ai_agent_id: params.aiAgentId,
        conversation_id: params.conversationId,
        event_type: candidate.eventType,
        signal_strength: candidate.signalStrength,
        summary: candidate.summary,
        metadata: {},
      })
      .select("id")
      .single();

    if (!candidate.suggestionTitle || !candidate.suggestionUpdate) {
      continue;
    }

    const duplicate = await supabaseServer
      .from("ai_improvement_suggestions")
      .select("id")
      .eq("company_id", params.companyId)
      .eq("ai_agent_id", params.aiAgentId)
      .eq("title", candidate.suggestionTitle)
      .eq("status", "pending")
      .limit(1)
      .maybeSingle();

    if (duplicate.data?.id) {
      continue;
    }

    await supabaseServer.from("ai_improvement_suggestions").insert({
      company_id: params.companyId,
      ai_agent_id: params.aiAgentId,
      source_event_id: eventInsert.data?.id ?? null,
      title: candidate.suggestionTitle,
      observation: candidate.summary,
      suggested_update: candidate.suggestionUpdate,
      status: "pending",
      metadata: {},
      created_at: nowIso(),
      updated_at: nowIso(),
    });
  }
}

async function updatePerformanceMetric(params: {
  companyId: string;
  aiAgentId: string | null;
  escalated: boolean;
  responseTimeMs: number;
  satisfactionDelta?: number;
}) {
  if (!params.aiAgentId) {
    return;
  }

  const day = new Date().toISOString().slice(0, 10);
  const existing = await supabaseServer
    .from("employee_performance_metrics")
    .select("*")
    .eq("company_id", params.companyId)
    .eq("ai_agent_id", params.aiAgentId)
    .eq("period_start", day)
    .eq("period_end", day)
    .maybeSingle();

  if (!existing.data) {
    const conversationsHandled = 1;
    const escalations = params.escalated ? 1 : 0;
    const satisfactionScore = params.satisfactionDelta ?? 80;
    const resolutionRate = params.escalated ? 65 : 92;
    const performanceScore = calculatePerformanceScore({
      conversationsHandled,
      resolutionRate,
      escalations,
      satisfactionScore,
      responseTimeMs: params.responseTimeMs,
    });

    await supabaseServer.from("employee_performance_metrics").insert({
      company_id: params.companyId,
      ai_agent_id: params.aiAgentId,
      period_start: day,
      period_end: day,
      conversations_handled: conversationsHandled,
      resolution_rate: resolutionRate,
      escalations,
      satisfaction_score: satisfactionScore,
      response_time_ms: params.responseTimeMs,
      performance_score: performanceScore,
      updated_at: nowIso(),
    });
    return;
  }

  const conversationsHandled = Number(existing.data.conversations_handled ?? 0) + 1;
  const escalations = Number(existing.data.escalations ?? 0) + (params.escalated ? 1 : 0);
  const satisfactionScore = Number(existing.data.satisfaction_score ?? 0) + (params.satisfactionDelta ?? 0);
  const avgSatisfaction = conversationsHandled > 0 ? satisfactionScore / conversationsHandled : 0;
  const currentResponse = Number(existing.data.response_time_ms ?? 0);
  const responseTimeMs =
    conversationsHandled > 0
      ? Math.round((currentResponse * (conversationsHandled - 1) + params.responseTimeMs) / conversationsHandled)
      : params.responseTimeMs;
  const resolutionRate = Math.max(
    0,
    Math.min(100, Number((((conversationsHandled - escalations) / conversationsHandled) * 100).toFixed(2))),
  );
  const performanceScore = calculatePerformanceScore({
    conversationsHandled,
    resolutionRate,
    escalations,
    satisfactionScore: avgSatisfaction,
    responseTimeMs,
  });

  await supabaseServer
    .from("employee_performance_metrics")
    .update({
      conversations_handled: conversationsHandled,
      resolution_rate: resolutionRate,
      escalations,
      satisfaction_score: Number(avgSatisfaction.toFixed(2)),
      response_time_ms: responseTimeMs,
      performance_score: performanceScore,
      updated_at: nowIso(),
    })
    .eq("id", existing.data.id);
}

export async function addInboxMessage(params: {
  companyId: string;
  conversationId: string;
  contactId: string | null;
  channel: IntegrationPlatform;
  direction: "incoming" | "outgoing" | "system";
  senderType: "customer" | "ai" | "human" | "system";
  senderId?: string | null;
  content: string;
  messageExternalId?: string | null;
  metadata?: Record<string, unknown>;
}) {
  const encoded = encodeMessageContent(params.content);
  const inserted = await supabaseServer
    .from("inbox_messages")
    .insert({
      company_id: params.companyId,
      conversation_id: params.conversationId,
      contact_id: params.contactId,
      channel: params.channel,
      direction: params.direction,
      sender_type: params.senderType,
      sender_id: params.senderId ?? null,
      content: encoded.content,
      content_ciphertext: encoded.content_ciphertext,
      message_external_id: params.messageExternalId ?? null,
      metadata: params.metadata ?? {},
      created_at: nowIso(),
    })
    .select("id")
    .single();

  if (inserted.error || !inserted.data?.id) {
    throw new Error(inserted.error?.message ?? "Failed to store inbox message.");
  }

  const unreadCountUpdate =
    params.direction === "incoming" ? { unread_count: "increment" as const } : { unread_count: "keep" as const };
  const existingConversation = await supabaseServer
    .from("inbox_conversations")
    .select("unread_count")
    .eq("id", params.conversationId)
    .maybeSingle();
  const currentUnread = Number(existingConversation.data?.unread_count ?? 0);
  const nextUnread =
    unreadCountUpdate.unread_count === "increment" ? currentUnread + 1 : currentUnread;

  await supabaseServer
    .from("inbox_conversations")
    .update({
      last_message: params.content.slice(0, 1000),
      last_message_at: nowIso(),
      unread_count: nextUnread,
      updated_at: nowIso(),
    })
    .eq("id", params.conversationId);

  return inserted.data.id as string;
}

export async function markConversationRead(companyId: string, conversationId: string) {
  await supabaseServer
    .from("inbox_conversations")
    .update({
      unread_count: 0,
      updated_at: nowIso(),
    })
    .eq("company_id", companyId)
    .eq("id", conversationId);
}

export async function listConversationMessages(params: {
  companyId: string;
  conversationId: string;
  limit?: number;
}) {
  const rows = await supabaseServer
    .from("inbox_messages")
    .select("id, conversation_id, direction, sender_type, sender_id, content, content_ciphertext, metadata, created_at")
    .eq("company_id", params.companyId)
    .eq("conversation_id", params.conversationId)
    .order("created_at", { ascending: true })
    .limit(params.limit ?? 500);

  return (rows.data ?? []).map((row) => ({
    id: row.id as string,
    conversationId: row.conversation_id as string,
    direction: row.direction as string,
    senderType: row.sender_type as string,
    senderId: (row.sender_id as string | null) ?? null,
    content: decodeMessageContent({
      content: (row.content as string | null) ?? null,
      content_ciphertext: (row.content_ciphertext as string | null) ?? null,
    }),
    metadata: (row.metadata as Record<string, unknown> | null) ?? {},
    createdAt: row.created_at as string,
  }));
}

export async function recordInboundOutboundExchange(params: {
  companyId: string;
  platform: IntegrationPlatform;
  customerIdentifier: string;
  userMessage: string;
  aiMessage: string;
  aiAgentId?: string | null;
  channelAccountExternalId?: string | null;
  channelAccountName?: string | null;
  eventMessageId?: string | null;
}) {
  const contactId = await getOrCreateContact({
    companyId: params.companyId,
    customerIdentifier: params.customerIdentifier,
    channel: params.platform,
  });
  const channelAccountId = await getOrCreateChannelAccount({
    companyId: params.companyId,
    platform: params.platform,
    externalAccountId: params.channelAccountExternalId ?? null,
    accountName: params.channelAccountName ?? null,
  });
  const conversation = await getOrCreateInboxConversation({
    companyId: params.companyId,
    contactId,
    channel: params.platform,
    assignedAiEmployeeId: params.aiAgentId ?? null,
    channelAccountId,
  });

  const analysis = await updateContactIntelligence({
    companyId: params.companyId,
    contactId,
    message: params.userMessage,
  });

  await addInboxMessage({
    companyId: params.companyId,
    conversationId: conversation.id,
    contactId,
    channel: params.platform,
    direction: "incoming",
    senderType: "customer",
    content: params.userMessage,
    messageExternalId: params.eventMessageId ?? null,
    metadata: {},
  });

  await addInboxMessage({
    companyId: params.companyId,
    conversationId: conversation.id,
    contactId,
    channel: params.platform,
    direction: "outgoing",
    senderType: "ai",
    content: params.aiMessage,
    metadata: {},
  });

  if (analysis.shouldEscalate) {
    await supabaseServer
      .from("inbox_conversations")
      .update({
        escalated_to_human: true,
        status: "pending",
        updated_at: nowIso(),
      })
      .eq("id", conversation.id);
  }

  await pushLearningInsights({
    companyId: params.companyId,
    aiAgentId: params.aiAgentId ?? null,
    conversationId: conversation.id,
    learningCandidates: analysis.learningCandidates,
  });

  await updatePerformanceMetric({
    companyId: params.companyId,
    aiAgentId: params.aiAgentId ?? null,
    escalated: analysis.shouldEscalate,
    responseTimeMs: 1500,
    satisfactionDelta: analysis.shouldEscalate ? -8 : 2,
  });

  return {
    conversationId: conversation.id,
    contactId,
    escalatedToHuman: analysis.shouldEscalate,
  };
}

