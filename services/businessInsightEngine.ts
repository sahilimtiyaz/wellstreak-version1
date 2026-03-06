import { analyzeInboundMessage, calculatePerformanceScore } from "@/lib/business-os-intelligence";
import { supabaseServer } from "@/lib/supabase-server";

type Channel = "whatsapp" | "instagram" | "facebook" | "telegram" | "webchat";
type InsightType = "trend" | "risk" | "opportunity" | "recommendation";

type IncomingMessageRow = {
  id: string;
  conversation_id: string;
  contact_id: string | null;
  channel: Channel;
  direction: "incoming" | "outgoing" | "system";
  content: string | null;
  created_at: string;
};

type ConversationRow = {
  id: string;
  contact_id: string | null;
  channel: Channel;
  assigned_ai_employee: string | null;
  status: "open" | "pending" | "resolved" | "closed";
  escalated_to_human: boolean;
  updated_at: string;
};

type ContactRow = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  channel_origin: Channel;
  tags: string[] | null;
  lead_score: number | null;
  purchase_intent: "unknown" | "low" | "medium" | "high" | null;
  last_seen: string | null;
};

type AgentRow = {
  id: string;
  display_name: string;
  role_key: string;
  role_label: string | null;
  status: string;
  is_active: boolean;
};

type PerformanceMetricRow = {
  ai_agent_id: string | null;
  conversations_handled: number | null;
  resolution_rate: number | null;
  escalations: number | null;
  satisfaction_score: number | null;
  response_time_ms: number | null;
  performance_score: number | null;
  period_end: string;
};

type InsightItem = {
  id: string;
  type: InsightType;
  title: string;
  recommendation: string;
  signalStrength: number;
  metadata?: Record<string, unknown>;
};

type HotLeadItem = {
  id: string;
  contactId: string | null;
  conversationId: string | null;
  customer: string;
  channel: Channel;
  intentScore: number;
  recommendedAction: string;
  signals: string[];
  lastSeen: string | null;
};

type EmployeeReviewItem = {
  agentId: string;
  employeeName: string;
  role: string;
  conversationsHandled: number;
  leadSignalsDetected: number;
  resolutionRate: number;
  customerSatisfaction: number;
  escalations: number;
  responseTimeMs: number;
  performanceScore: number;
  strength: string;
  weakness: string;
  suggestion: string;
};

type AutomationRecommendationSeed = {
  title: string;
  description: string;
  triggerConfig: Record<string, unknown>;
  actionConfig: Record<string, unknown>;
  signalStrength: number;
};

export type CommandCenterSnapshot = {
  executiveOverview: {
    conversationsToday: number;
    leadsDetected: number;
    highIntentCustomers: number;
    supportIssues: number;
    avgAiResponseTimeSeconds: number;
  };
  strategicInsights: InsightItem[];
  hotLeads: HotLeadItem[];
  employeeReviews: EmployeeReviewItem[];
  dailyReport: {
    generatedAt: string;
    text: string;
  };
  trends: {
    topChannel: Channel | "none";
    peakHours: string;
    topProductRequested: string;
    commonSupportIssue: string;
  };
  automationRecommendations: Array<{
    id: string;
    title: string;
    description: string;
    status: "pending" | "applied" | "ignored";
    createdAt: string;
  }>;
};

type QueryErrorLike = {
  code?: string | null;
  message?: string | null;
};

type LegacyConversationRecord = {
  id: string;
  employee_id: string | null;
  platform: string | null;
  customer_identifier: string | null;
  message: string | null;
  sender: "user" | "ai" | "system";
  created_at: string;
};

type LegacyEmployeeRow = {
  id: string;
  role: string;
  tone: string | null;
  is_active: boolean;
};

function startOfTodayIso() {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return now.toISOString();
}

function todayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function asNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return parsed;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function normalizeText(input: string | null | undefined) {
  return typeof input === "string" ? input.trim() : "";
}

function keywordCount(text: string, keywords: string[]) {
  const normalized = text.toLowerCase();
  return keywords.reduce((sum, keyword) => sum + (normalized.includes(keyword) ? 1 : 0), 0);
}

function resolveLeadAction(score: number) {
  if (score >= 85) {
    return "Send payment link immediately and offer assisted checkout.";
  }
  if (score >= 70) {
    return "Book a call within 15 minutes and share concise ROI proof.";
  }
  if (score >= 45) {
    return "Share pricing + use-case proof, then schedule a follow-up in 1 hour.";
  }
  return "Continue qualification and gather budget, timeline, and decision authority.";
}

function formatPeakHours(hour: number | null) {
  if (hour === null) {
    return "Insufficient data";
  }
  const endHour = (hour + 2) % 24;
  const startLabel = hour === 0 ? "12AM" : hour < 12 ? `${hour}AM` : hour === 12 ? "12PM" : `${hour - 12}PM`;
  const endLabel =
    endHour === 0 ? "12AM" : endHour < 12 ? `${endHour}AM` : endHour === 12 ? "12PM" : `${endHour - 12}PM`;
  return `${startLabel}-${endLabel}`;
}

function buildDailyReportText(params: {
  executive: CommandCenterSnapshot["executiveOverview"];
  topQuestion: string;
  topChannel: string;
  insight: string;
}) {
  return [
    "Daily Business Report",
    "",
    `Conversations: ${params.executive.conversationsToday}`,
    `Leads Generated: ${params.executive.leadsDetected}`,
    `High Intent Prospects: ${params.executive.highIntentCustomers}`,
    `Support Issues: ${params.executive.supportIssues}`,
    `Average AI Response Time: ${params.executive.avgAiResponseTimeSeconds}s`,
    `Top Channel: ${params.topChannel}`,
    "",
    `Top Customer Question: ${params.topQuestion}`,
    "",
    `Recommendation: ${params.insight}`,
  ].join("\n");
}

function isMissingRelationError(error: QueryErrorLike | null | undefined) {
  const message = String(error?.message ?? "").toLowerCase();
  return error?.code === "42P01" || (message.includes("relation") && message.includes("does not exist"));
}

function normalizeChannel(value: string | null | undefined): Channel {
  const normalized = String(value ?? "").toLowerCase();
  if (normalized === "whatsapp" || normalized === "instagram" || normalized === "facebook" || normalized === "telegram") {
    return normalized;
  }
  return "webchat";
}

function buildFallbackContacts(messages: LegacyConversationRecord[]) {
  const contacts = new Map<string, ContactRow>();
  for (const row of messages) {
    const identifier = normalizeText(row.customer_identifier);
    if (!identifier || contacts.has(identifier)) {
      continue;
    }

    contacts.set(identifier, {
      id: identifier,
      name: identifier.includes("@") ? identifier.split("@")[0] : null,
      phone: identifier.includes("@") ? null : identifier,
      email: identifier.includes("@") ? identifier : null,
      channel_origin: normalizeChannel(row.platform),
      tags: [],
      lead_score: 0,
      purchase_intent: "unknown",
      last_seen: row.created_at,
    });
  }

  return Array.from(contacts.values());
}

async function fetchFallbackAgents(companyId: string) {
  const aiAgentsResult = await supabaseServer
    .from("ai_agents")
    .select("id,display_name,role_key,role_label,status,is_active")
    .eq("company_id", companyId)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (!aiAgentsResult.error) {
    return (aiAgentsResult.data ?? []) as AgentRow[];
  }

  if (!isMissingRelationError(aiAgentsResult.error)) {
    throw new Error(aiAgentsResult.error.message ?? "Failed to fetch AI agents.");
  }

  const legacyEmployeesResult = await supabaseServer
    .from("employees")
    .select("id,role,tone,is_active")
    .eq("company_id", companyId)
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (legacyEmployeesResult.error) {
    if (isMissingRelationError(legacyEmployeesResult.error)) {
      return [];
    }
    throw new Error(legacyEmployeesResult.error.message ?? "Failed to fetch legacy employees.");
  }

  return ((legacyEmployeesResult.data ?? []) as LegacyEmployeeRow[]).map((row) => ({
    id: row.id,
    display_name: row.role === "hr" ? "HR AI" : row.role === "support" ? "Support AI" : "Sales AI",
    role_key: row.role,
    role_label: `${row.role.toUpperCase()} AI`,
    status: row.is_active ? "online" : "offline",
    is_active: row.is_active,
  }));
}

async function fetchLegacyCommandData(companyId: string) {
  const [legacyMessagesResult, agents, metricsResult] = await Promise.all([
    supabaseServer
      .from("conversations")
      .select("id,employee_id,platform,customer_identifier,message,sender,created_at")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false })
      .limit(6000),
    fetchFallbackAgents(companyId),
    supabaseServer
      .from("employee_performance_metrics")
      .select(
        "ai_agent_id,conversations_handled,resolution_rate,escalations,satisfaction_score,response_time_ms,performance_score,period_end",
      )
      .eq("company_id", companyId)
      .order("period_end", { ascending: false })
      .limit(1200),
  ]);

  if (legacyMessagesResult.error) {
    throw new Error(legacyMessagesResult.error.message ?? "Failed to fetch legacy conversations.");
  }

  const legacyMessages = (legacyMessagesResult.data ?? []) as LegacyConversationRecord[];
  const messages = legacyMessages
    .slice()
    .reverse()
    .map((row) => {
      const identifier = normalizeText(row.customer_identifier) || "unknown-customer";
      const channel = normalizeChannel(row.platform);
      return {
        id: row.id,
        conversation_id: `legacy:${channel}:${identifier}`,
        contact_id: identifier,
        channel,
        direction: row.sender === "user" ? "incoming" : row.sender === "ai" ? "outgoing" : "system",
        content: row.message,
        created_at: row.created_at,
      } satisfies IncomingMessageRow;
    });

  const conversationsMap = new Map<string, ConversationRow>();
  for (const row of legacyMessages) {
    const identifier = normalizeText(row.customer_identifier) || "unknown-customer";
    const channel = normalizeChannel(row.platform);
    const conversationId = `legacy:${channel}:${identifier}`;
    const current = conversationsMap.get(conversationId);
    if (!current) {
      conversationsMap.set(conversationId, {
        id: conversationId,
        contact_id: identifier,
        channel,
        assigned_ai_employee: null,
        status: "open",
        escalated_to_human: false,
        updated_at: row.created_at,
      });
      continue;
    }

    if (row.created_at > current.updated_at) {
      current.updated_at = row.created_at;
    }
  }

  const metrics =
    metricsResult.error && isMissingRelationError(metricsResult.error)
      ? []
      : metricsResult.error
        ? (() => {
            throw new Error(metricsResult.error.message ?? "Failed to fetch performance metrics.");
          })()
        : ((metricsResult.data ?? []) as PerformanceMetricRow[]);

  const incomingToday = messages.filter((item) => item.direction === "incoming" && item.created_at >= startOfTodayIso());

  return {
    messages,
    conversations: Array.from(conversationsMap.values()),
    contacts: buildFallbackContacts(legacyMessages),
    agents,
    metrics,
    incomingToday,
  };
}

async function fetchCommandData(companyId: string) {
  const dayStart = startOfTodayIso();
  const [messagesResult, conversationsResult, contactsResult, agentsResult, metricsResult] = await Promise.all([
    supabaseServer
      .from("inbox_messages")
      .select("id,conversation_id,contact_id,channel,direction,content,created_at")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false })
      .limit(6000),
    supabaseServer
      .from("inbox_conversations")
      .select("id,contact_id,channel,assigned_ai_employee,status,escalated_to_human,updated_at")
      .eq("company_id", companyId)
      .order("updated_at", { ascending: false })
      .limit(4000),
    supabaseServer
      .from("crm_contacts")
      .select("id,name,phone,email,channel_origin,tags,lead_score,purchase_intent,last_seen")
      .eq("company_id", companyId)
      .order("last_seen", { ascending: false })
      .limit(3000),
    supabaseServer
      .from("ai_agents")
      .select("id,display_name,role_key,role_label,status,is_active")
      .eq("company_id", companyId)
      .eq("is_active", true)
      .order("created_at", { ascending: false }),
    supabaseServer
      .from("employee_performance_metrics")
      .select(
        "ai_agent_id,conversations_handled,resolution_rate,escalations,satisfaction_score,response_time_ms,performance_score,period_end",
      )
      .eq("company_id", companyId)
      .order("period_end", { ascending: false })
      .limit(1200),
  ]);

  if (
    isMissingRelationError(messagesResult.error) ||
    isMissingRelationError(conversationsResult.error) ||
    isMissingRelationError(contactsResult.error)
  ) {
    return fetchLegacyCommandData(companyId);
  }

  if (messagesResult.error) {
    throw new Error(messagesResult.error.message);
  }
  if (conversationsResult.error) {
    throw new Error(conversationsResult.error.message);
  }
  if (contactsResult.error) {
    throw new Error(contactsResult.error.message);
  }
  if (agentsResult.error && !isMissingRelationError(agentsResult.error)) {
    throw new Error(agentsResult.error.message);
  }
  if (metricsResult.error && !isMissingRelationError(metricsResult.error)) {
    throw new Error(metricsResult.error.message);
  }

  const messages = ((messagesResult.data ?? []) as IncomingMessageRow[]).slice().reverse();
  const conversations = (conversationsResult.data ?? []) as ConversationRow[];
  const contacts = (contactsResult.data ?? []) as ContactRow[];
  const agents = agentsResult.error ? await fetchFallbackAgents(companyId) : ((agentsResult.data ?? []) as AgentRow[]);
  const metrics = metricsResult.error ? [] : ((metricsResult.data ?? []) as PerformanceMetricRow[]);

  const incomingToday = messages.filter((item) => item.direction === "incoming" && item.created_at >= dayStart);
  return { messages, conversations, contacts, agents, metrics, incomingToday };
}

function buildSnapshotFromData(data: Awaited<ReturnType<typeof fetchCommandData>>): Omit<CommandCenterSnapshot, "automationRecommendations"> & {
  automationSeeds: AutomationRecommendationSeed[];
} {
  const contactMap = new Map<string, ContactRow>(data.contacts.map((item) => [item.id, item]));
  const conversationMap = new Map<string, ConversationRow>(data.conversations.map((item) => [item.id, item]));
  const latestMetricByAgent = new Map<string, PerformanceMetricRow>();
  data.metrics.forEach((metric) => {
    if (!metric.ai_agent_id || latestMetricByAgent.has(metric.ai_agent_id)) {
      return;
    }
    latestMetricByAgent.set(metric.ai_agent_id, metric);
  });

  const channelCount = new Map<Channel, number>();
  const hourCount = new Map<number, number>();
  const keywordStats = {
    pricing: 0,
    delivery: 0,
    discount: 0,
    payment: 0,
    support: 0,
    refund: 0,
  };
  let supportIssues = 0;

  const leadMap = new Map<string, HotLeadItem>();
  const leadSignalsByAgent = new Map<string, number>();

  for (const message of data.messages) {
    const text = normalizeText(message.content);
    if (!text || message.direction !== "incoming") {
      continue;
    }

    channelCount.set(message.channel, (channelCount.get(message.channel) ?? 0) + 1);
    const hour = new Date(message.created_at).getHours();
    hourCount.set(hour, (hourCount.get(hour) ?? 0) + 1);

    keywordStats.pricing += keywordCount(text, ["price", "cost", "pricing", "quote"]);
    keywordStats.delivery += keywordCount(text, ["delivery", "shipping", "dispatch", "eta", "timeline"]);
    keywordStats.discount += keywordCount(text, ["discount", "offer", "coupon", "deal"]);
    keywordStats.payment += keywordCount(text, ["payment", "pay", "upi", "card", "invoice"]);
    keywordStats.support += keywordCount(text, ["issue", "problem", "error", "help", "support", "not working"]);
    keywordStats.refund += keywordCount(text, ["refund", "cancel", "chargeback", "money back"]);

    const contact = message.contact_id ? contactMap.get(message.contact_id) : null;
    const existingLead = asNumber(contact?.lead_score ?? 0, 0);
    const analysis = analyzeInboundMessage({
      message: text,
      existingLeadScore: existingLead,
    });

    if (analysis.tags.includes("support request") || analysis.tags.includes("refund request") || analysis.tags.includes("complaint")) {
      supportIssues += 1;
    }

    const manualBoost = keywordCount(text, ["price", "payment", "buy", "purchase", "shipping", "delivery"]) * 4;
    const intentScore = clamp(Math.max(existingLead, analysis.leadScore + manualBoost), 0, 100);
    const leadKey = message.contact_id ?? `conversation:${message.conversation_id}`;
    const candidate = leadMap.get(leadKey);
    const recommendedAction = resolveLeadAction(intentScore);
    const customerLabel =
      normalizeText(contact?.name) || normalizeText(contact?.phone) || normalizeText(contact?.email) || "Unknown customer";

    if (!candidate || intentScore >= candidate.intentScore) {
      leadMap.set(leadKey, {
        id: leadKey,
        contactId: message.contact_id,
        conversationId: message.conversation_id,
        customer: customerLabel,
        channel: message.channel,
        intentScore,
        recommendedAction,
        signals: Array.from(new Set(analysis.tags)),
        lastSeen: message.created_at,
      });
    }

    const conversation = conversationMap.get(message.conversation_id);
    const agentId = conversation?.assigned_ai_employee;
    if (agentId && intentScore >= 45) {
      leadSignalsByAgent.set(agentId, (leadSignalsByAgent.get(agentId) ?? 0) + 1);
    }
  }

  const hotLeads = Array.from(leadMap.values())
    .filter((item) => item.intentScore >= 45)
    .sort((a, b) => b.intentScore - a.intentScore)
    .slice(0, 15);

  const highIntentCustomers = hotLeads.filter((lead) => lead.intentScore >= 75).length;
  const leadsDetected = hotLeads.length;

  const pendingIncomingByConversation = new Map<string, number[]>();
  const responseDiffs: number[] = [];
  for (const row of data.messages) {
    const timestampMs = new Date(row.created_at).getTime();
    if (row.direction === "incoming") {
      const queue = pendingIncomingByConversation.get(row.conversation_id) ?? [];
      queue.push(timestampMs);
      pendingIncomingByConversation.set(row.conversation_id, queue);
      continue;
    }
    if (row.direction === "outgoing") {
      const queue = pendingIncomingByConversation.get(row.conversation_id);
      if (queue && queue.length > 0) {
        const incomingTs = queue.shift() ?? timestampMs;
        const diff = Math.max(0, timestampMs - incomingTs);
        if (diff <= 7_200_000) {
          responseDiffs.push(diff / 1000);
        }
      }
    }
  }
  const avgAiResponseTimeSeconds =
    responseDiffs.length > 0
      ? Number((responseDiffs.reduce((sum, value) => sum + value, 0) / responseDiffs.length).toFixed(1))
      : 0;

  const executiveOverview = {
    conversationsToday: data.incomingToday.length,
    leadsDetected,
    highIntentCustomers,
    supportIssues,
    avgAiResponseTimeSeconds,
  };

  const topChannelEntry = Array.from(channelCount.entries()).sort((a, b) => b[1] - a[1])[0] ?? null;
  const topChannel: Channel | "none" = topChannelEntry ? topChannelEntry[0] : "none";

  const peakHourEntry = Array.from(hourCount.entries()).sort((a, b) => b[1] - a[1])[0] ?? null;
  const peakHours = formatPeakHours(peakHourEntry?.[0] ?? null);

  const topProductRequested =
    keywordStats.pricing >= keywordStats.delivery && keywordStats.pricing >= keywordStats.discount
      ? "Pricing & package details"
      : keywordStats.delivery >= keywordStats.discount
        ? "Delivery timeline details"
        : "Discount-oriented offers";

  const commonSupportIssue =
    keywordStats.refund > keywordStats.support ? "Refund and cancellation requests" : "Technical support and issue resolution";

  const strategicInsights: InsightItem[] = [];
  if (keywordStats.delivery >= 3) {
    strategicInsights.push({
      id: "delivery_faq_gap",
      type: "recommendation",
      title: "Customers frequently ask delivery timelines.",
      recommendation: "Add delivery SLA in training FAQs and auto-respond with a standard delivery window.",
      signalStrength: clamp(keywordStats.delivery / 10, 0, 1),
      metadata: { count: keywordStats.delivery },
    });
  }
  if (keywordStats.discount >= 3) {
    strategicInsights.push({
      id: "discount_pattern",
      type: "opportunity",
      title: "Discount negotiation appears in multiple conversations.",
      recommendation: "Introduce a controlled offer after second buying-intent signal to improve close rate.",
      signalStrength: clamp(keywordStats.discount / 10, 0, 1),
      metadata: { count: keywordStats.discount },
    });
  }
  if (keywordStats.refund >= 2) {
    strategicInsights.push({
      id: "refund_risk",
      type: "risk",
      title: "Refund and cancellation risk is rising.",
      recommendation: "Enable human takeover for refund keywords and apply proactive retention script.",
      signalStrength: clamp(keywordStats.refund / 8, 0, 1),
      metadata: { count: keywordStats.refund },
    });
  }
  if (topChannel !== "none") {
    strategicInsights.push({
      id: "top_channel",
      type: "trend",
      title: `${topChannel.toUpperCase()} is generating the highest interaction volume.`,
      recommendation: `Prioritize automation coverage and high-intent routing for ${topChannel.toUpperCase()} conversations.`,
      signalStrength: 0.72,
      metadata: { topChannel },
    });
  }
  if (strategicInsights.length === 0) {
    strategicInsights.push({
      id: "baseline_insight",
      type: "trend",
      title: "Conversation volume is still building.",
      recommendation: "Continue collecting message data to unlock stronger strategic recommendations.",
      signalStrength: 0.32,
      metadata: {},
    });
  }

  const conversationsByAgent = new Map<string, number>();
  let resolvedByAgent = new Map<string, number>();
  let escalationsByAgent = new Map<string, number>();
  data.conversations.forEach((conversation) => {
    if (!conversation.assigned_ai_employee) {
      return;
    }
    const key = conversation.assigned_ai_employee;
    conversationsByAgent.set(key, (conversationsByAgent.get(key) ?? 0) + 1);
    if (conversation.status === "resolved" || conversation.status === "closed") {
      resolvedByAgent.set(key, (resolvedByAgent.get(key) ?? 0) + 1);
    }
    if (conversation.escalated_to_human) {
      escalationsByAgent.set(key, (escalationsByAgent.get(key) ?? 0) + 1);
    }
  });

  const employeeReviews: EmployeeReviewItem[] = data.agents.map((agent) => {
    const metric = latestMetricByAgent.get(agent.id);
    const conversationsHandled = asNumber(metric?.conversations_handled ?? conversationsByAgent.get(agent.id) ?? 0, 0);
    const resolutionRateRaw =
      metric?.resolution_rate ??
      (conversationsHandled > 0 ? ((resolvedByAgent.get(agent.id) ?? 0) / conversationsHandled) * 100 : 0);
    const resolutionRate = Number(clamp(asNumber(resolutionRateRaw, 0), 0, 100).toFixed(2));
    const escalations = asNumber(metric?.escalations ?? escalationsByAgent.get(agent.id) ?? 0, 0);
    const customerSatisfaction = Number(clamp(asNumber(metric?.satisfaction_score ?? 0, 0), 0, 100).toFixed(2));
    const responseTimeMs = Math.round(
      asNumber(metric?.response_time_ms ?? (avgAiResponseTimeSeconds > 0 ? avgAiResponseTimeSeconds * 1000 : 0), 0),
    );
    const leadSignalsDetected = leadSignalsByAgent.get(agent.id) ?? 0;
    const performanceScore =
      metric?.performance_score !== null && metric?.performance_score !== undefined
        ? Number(clamp(asNumber(metric.performance_score, 0), 0, 100).toFixed(2))
        : calculatePerformanceScore({
            conversationsHandled,
            resolutionRate,
            escalations,
            satisfactionScore: customerSatisfaction,
            responseTimeMs,
          });

    const strength =
      resolutionRate >= 80
        ? "High resolution consistency."
        : leadSignalsDetected >= 8
          ? "Strong lead-signal recognition."
          : responseTimeMs > 0 && responseTimeMs <= 3000
            ? "Fast response execution."
            : "Stable output under current workload.";

    const weakness =
      escalations > Math.max(2, Math.floor(conversationsHandled * 0.2))
        ? "Escalation frequency is higher than expected."
        : customerSatisfaction > 0 && customerSatisfaction < 70
          ? "Satisfaction trend needs improvement."
          : resolutionRate < 60
            ? "Resolution performance is below target."
            : "No critical weakness detected.";

    const suggestion =
      weakness.includes("Escalation")
        ? "Add stricter triage rules and confidence threshold before escalations."
        : weakness.includes("Satisfaction")
          ? "Inject empathy-first templates and role-specific objection playbooks."
          : weakness.includes("Resolution")
            ? "Expand FAQ depth and enforce one-question clarification workflow."
            : "Add role-specific proof snippets to improve conversion quality.";

    return {
      agentId: agent.id,
      employeeName: agent.display_name,
      role: agent.role_label ?? agent.role_key,
      conversationsHandled,
      leadSignalsDetected,
      resolutionRate,
      customerSatisfaction,
      escalations,
      responseTimeMs,
      performanceScore,
      strength,
      weakness,
      suggestion,
    };
  });

  const automationSeeds: AutomationRecommendationSeed[] = [];
  if (keywordStats.pricing >= 3) {
    automationSeeds.push({
      title: "Auto-respond pricing inquiries",
      description: "Trigger pricing reply when a customer asks about cost or pricing.",
      triggerConfig: { field: "message", operator: "contains", value: "price" },
      actionConfig: {
        actionType: "send_message",
        message: "Here is our pricing overview. If you share your use case, I can suggest the best plan instantly.",
      },
      signalStrength: 0.78,
    });
  }
  if (keywordStats.delivery >= 3) {
    automationSeeds.push({
      title: "Auto-respond delivery timeline",
      description: "Trigger delivery SLA response for shipping and timeline questions.",
      triggerConfig: { field: "message", operator: "contains", value: "delivery" },
      actionConfig: {
        actionType: "send_message",
        message: "Standard delivery timeline is 3-5 business days. I can also check priority options for your order.",
      },
      signalStrength: 0.74,
    });
  }
  if (keywordStats.refund >= 2) {
    automationSeeds.push({
      title: "Refund risk escalation assistant",
      description: "Trigger retention-safe response and suggest human takeover on refund keywords.",
      triggerConfig: { field: "message", operator: "contains", value: "refund" },
      actionConfig: {
        actionType: "send_message",
        message: "I can help resolve this quickly. Would you like me to connect a specialist right now for priority support?",
      },
      signalStrength: 0.82,
    });
  }

  const topInsight = strategicInsights[0]?.recommendation ?? "Keep collecting structured interaction data for stronger recommendations.";
  const topQuestion =
    keywordStats.delivery >= keywordStats.pricing && keywordStats.delivery >= keywordStats.discount
      ? "What is delivery time?"
      : keywordStats.pricing >= keywordStats.discount
        ? "What is the price?"
        : "Do you have any discount?";

  const dailyReport = {
    generatedAt: new Date().toISOString(),
    text: buildDailyReportText({
      executive: executiveOverview,
      topQuestion,
      topChannel: topChannel === "none" ? "Not enough data" : topChannel.toUpperCase(),
      insight: topInsight,
    }),
  };

  return {
    executiveOverview,
    strategicInsights,
    hotLeads,
    employeeReviews,
    dailyReport,
    trends: {
      topChannel,
      peakHours,
      topProductRequested,
      commonSupportIssue,
    },
    automationSeeds,
  };
}

async function persistSnapshot(companyId: string, snapshot: Omit<CommandCenterSnapshot, "automationRecommendations"> & {
  automationSeeds: AutomationRecommendationSeed[];
}) {
  const today = todayDateKey();
  const now = new Date().toISOString();

  try {
    await supabaseServer.from("command_center_reports").upsert(
      {
        company_id: companyId,
        report_date: today,
        report_text: snapshot.dailyReport.text,
        executive_summary: snapshot.executiveOverview,
        report_payload: {
          executiveOverview: snapshot.executiveOverview,
          strategicInsights: snapshot.strategicInsights,
          hotLeads: snapshot.hotLeads,
          trends: snapshot.trends,
        },
        updated_at: now,
      },
      { onConflict: "company_id,report_date" },
    );

    await supabaseServer.from("lead_intelligence").delete().eq("company_id", companyId).eq("detected_on", today);
    if (snapshot.hotLeads.length > 0) {
      await supabaseServer.from("lead_intelligence").insert(
        snapshot.hotLeads.map((item) => ({
          company_id: companyId,
          contact_id: item.contactId,
          conversation_id: item.conversationId,
          channel: item.channel,
          intent_score: item.intentScore,
          signals: item.signals,
          recommended_action: item.recommendedAction,
          status: "open",
          detected_on: today,
          detected_at: now,
          metadata: {
            customer: item.customer,
            lastSeen: item.lastSeen,
          },
        })),
      );
    }

    await supabaseServer.from("employee_performance_reviews").delete().eq("company_id", companyId).eq("review_date", today);
    if (snapshot.employeeReviews.length > 0) {
      await supabaseServer.from("employee_performance_reviews").insert(
        snapshot.employeeReviews.map((item) => ({
          company_id: companyId,
          ai_agent_id: item.agentId,
          review_date: today,
          conversations_handled: item.conversationsHandled,
          lead_signals_detected: item.leadSignalsDetected,
          resolution_rate: item.resolutionRate,
          customer_satisfaction: item.customerSatisfaction,
          escalations: item.escalations,
          response_time_ms: item.responseTimeMs,
          performance_score: item.performanceScore,
          strength: item.strength,
          weakness: item.weakness,
          suggestion: item.suggestion,
          metadata: {
            role: item.role,
            employeeName: item.employeeName,
          },
          updated_at: now,
        })),
      );
    }

    await supabaseServer.from("business_insights").delete().eq("company_id", companyId).eq("insight_date", today);
    if (snapshot.strategicInsights.length > 0) {
      await supabaseServer.from("business_insights").insert(
        snapshot.strategicInsights.map((item) => ({
          company_id: companyId,
          insight_type: item.type,
          title: item.title,
          body: item.recommendation,
          signal_strength: Number((item.signalStrength * 100).toFixed(2)),
          insight_date: today,
          metadata: item.metadata ?? {},
        })),
      );
    }

    const existingRecommendations = await supabaseServer
      .from("automation_recommendations")
      .select("title")
      .eq("company_id", companyId)
      .in("status", ["pending", "applied"]);

    const existingTitles = new Set((existingRecommendations.data ?? []).map((item) => item.title.trim().toLowerCase()));
    const toInsert = snapshot.automationSeeds.filter((seed) => !existingTitles.has(seed.title.trim().toLowerCase()));
    if (toInsert.length > 0) {
      await supabaseServer.from("automation_recommendations").insert(
        toInsert.map((seed) => ({
          company_id: companyId,
          source: "command_center",
          title: seed.title,
          description: seed.description,
          trigger_config: seed.triggerConfig,
          action_config: seed.actionConfig,
          status: "pending",
          metadata: {
            signalStrength: seed.signalStrength,
          },
          updated_at: now,
        })),
      );
    }
  } catch (error) {
    console.warn("Command center snapshot persistence skipped.", error);
  }
}

async function fetchRecommendations(companyId: string) {
  const result = await supabaseServer
    .from("automation_recommendations")
    .select("id,title,description,status,created_at")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(24);

  if (result.error) {
    return [];
  }

  return (result.data ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    description: item.description,
    status: item.status as "pending" | "applied" | "ignored",
    createdAt: item.created_at,
  }));
}

export async function generateBusinessCommandCenterSnapshot(
  companyId: string,
  options?: {
    persist?: boolean;
  },
): Promise<CommandCenterSnapshot> {
  const shouldPersist = options?.persist ?? true;
  const data = await fetchCommandData(companyId);
  const draft = buildSnapshotFromData(data);

  if (shouldPersist) {
    await persistSnapshot(companyId, draft);
  }

  const recommendations = await fetchRecommendations(companyId);
  return {
    executiveOverview: draft.executiveOverview,
    strategicInsights: draft.strategicInsights,
    hotLeads: draft.hotLeads,
    employeeReviews: draft.employeeReviews,
    dailyReport: draft.dailyReport,
    trends: draft.trends,
    automationRecommendations: recommendations,
  };
}
