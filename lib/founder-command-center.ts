import { PLAN_CONFIG } from "@/lib/constants";
import { decryptSecret } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type QueryErrorLike = {
  code?: string | null;
  message?: string | null;
};

type UserRow = {
  id: string;
  email: string | null;
  company_id: string | null;
  created_at: string;
};

type CompanyRow = {
  id: string;
  company_name: string | null;
  name: string | null;
  created_at: string;
};

type SubscriptionRow = {
  id: string;
  company_id: string;
  plan_type: keyof typeof PLAN_CONFIG | "trial";
  status: string;
  created_at: string;
  trial_ends_at: string | null;
  ends_at: string | null;
};

type AiAgentRow = {
  id: string;
  company_id: string;
  role_key: string | null;
  role_label: string | null;
  display_name: string | null;
  status: string | null;
  is_active: boolean | null;
  created_at: string;
};

type LegacyEmployeeRow = {
  id: string;
  company_id: string;
  role: string | null;
  is_active: boolean | null;
  created_at: string;
};

type IntegrationRow = {
  company_id: string;
  platform: string;
  is_active: boolean | null;
};

type ConversationRow = {
  id: string;
  company_id: string;
  employee_id: string | null;
  platform: string | null;
  customer_identifier: string | null;
  message: string | null;
  sender: "user" | "ai";
  created_at: string;
};

type InboxConversationRow = {
  id: string;
  company_id: string;
  contact_id: string | null;
  channel: string;
  assigned_ai_employee: string | null;
  status: string;
  updated_at: string;
  created_at: string;
};

type InboxMessageRow = {
  id: string;
  conversation_id: string;
  direction: "incoming" | "outgoing" | "system";
  sender_type: "customer" | "ai" | "human" | "system";
  content: string | null;
  content_ciphertext: string | null;
  created_at: string;
};

type ContactRow = {
  id: string;
  company_id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
};

type AuditLogRow = {
  id: string;
  company_id: string | null;
  user_id: string | null;
  action: string;
  resource: string;
  details: Record<string, unknown> | null;
  created_at: string;
};

type AiUsageRow = {
  id: string;
  company_id: string;
  provider: string;
  model: string;
  status: "success" | "failed";
  estimated_cost_usd: number | null;
  error_message: string | null;
  created_at: string;
};

type SupportTicketRow = {
  id: string;
  company_id: string | null;
  category: string;
  status: string;
  subject: string;
  created_at: string;
};

export type FounderOverview = {
  overview: {
    totalUsers: number;
    totalCompanies: number;
    activeCompaniesToday: number;
    activeAiEmployees: number;
    totalConversationsToday: number;
    newSignupsToday: number;
  };
  revenue: {
    mrrInr: number;
    activeSubscriptions: number;
    trialUsers: number;
    cancelledSubscriptions: number;
    upcomingTrialExpirations: number;
  };
  apiUsage: {
    requestsToday: {
      groq: number;
      gemini: number;
      anthropic: number;
      openai: number;
      other: number;
    };
    estimatedCostUsdToday: number;
    estimatedCostUsdTotal: number;
    failedToday: number;
  };
  userAnalytics: {
    dau: number;
    wau: number;
    mau: number;
    averageSessionDurationMinutes: number;
    mostUsedPlatformFeature: string;
  };
  performance: {
    newUsersToday: number;
    trialToPaidConversionRate: number;
    customerChurnRate: number;
    userRetentionPercentage: number;
  };
  alerts: Array<{
    id: string;
    level: "critical" | "warning" | "info";
    source: string;
    title: string;
    detail: string;
    createdAt: string;
  }>;
  activityFeed: Array<{
    id: string;
    type: "user_signup" | "company_created" | "employee_hired" | "conversation_started";
    label: string;
    companyName: string | null;
    createdAt: string;
  }>;
  liveConversations: Array<{
    id: string;
    companyName: string;
    employeeRole: "sales" | "support" | "hr" | "custom";
    employeeLabel: string;
    customerLabel: string;
    customerMessage: string;
    aiResponse: string;
    channel: string;
    timestamp: string;
  }>;
  companies: Array<{
    id: string;
    companyName: string;
    signupDate: string;
    aiEmployeesHired: number;
    channelsConnected: number;
    conversationsToday: number;
    subscriptionPlan: string;
    activityScore: number;
  }>;
};

function startOfDay(offsetDays = 0) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString();
}

function isMissingRelationError(error: QueryErrorLike | null | undefined) {
  const message = String(error?.message ?? "").toLowerCase();
  return error?.code === "42P01" || (message.includes("relation") && message.includes("does not exist"));
}

function asNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function formatCompanyName(company: CompanyRow | undefined) {
  return company?.company_name?.trim() || company?.name?.trim() || company?.id || "Unknown company";
}

function normalizeProvider(provider: string) {
  const normalized = provider.trim().toLowerCase();
  if (normalized === "groq" || normalized === "grok") {
    return "groq";
  }
  if (normalized === "gemini" || normalized.startsWith("google")) {
    return "gemini";
  }
  if (normalized === "anthropic" || normalized === "claude") {
    return "anthropic";
  }
  if (normalized === "openai") {
    return "openai";
  }
  return "other";
}

function getMonthlyPlanValue(planType: SubscriptionRow["plan_type"]) {
  if (planType === "trial") {
    return 0;
  }
  const config = PLAN_CONFIG[planType];
  if (!config) {
    return 0;
  }
  return config.cycle === "yearly" ? config.amountInInr / 12 : config.amountInInr;
}

function decodeMessage(row: Pick<InboxMessageRow, "content" | "content_ciphertext">) {
  if (row.content?.trim()) {
    return row.content.trim();
  }
  const decrypted = decryptSecret(row.content_ciphertext ?? "");
  return decrypted.trim();
}

async function optionalSelect<T>(table: string, select: string, build?: (query: any) => any) {
  const base = supabaseServer.from(table).select(select);
  const query = build ? (build(base as never) as PromiseLike<{ data: T[] | null; error: QueryErrorLike | null }>) : (base as PromiseLike<{ data: T[] | null; error: QueryErrorLike | null }>);
  const result = await query;
  if (result.error && !isMissingRelationError(result.error)) {
    throw new Error(result.error.message ?? `Failed to query ${table}.`);
  }
  if (result.error) {
    return [] as T[];
  }
  return (result.data ?? []) as T[];
}

function buildSessionMetrics(auditLogs: AuditLogRow[]) {
  const dayStart = new Date(startOfDay()).getTime();
  const weekStart = new Date(startOfDay(-6)).getTime();
  const monthStart = new Date(startOfDay(-29)).getTime();

  const dailyUsers = new Set<string>();
  const weeklyUsers = new Set<string>();
  const monthlyUsers = new Set<string>();
  const featureCounts = new Map<string, number>();
  const sessionsByUser = new Map<string, number[]>();

  for (const log of auditLogs) {
    if (!log.user_id) {
      continue;
    }
    const ts = new Date(log.created_at).getTime();
    if (ts >= dayStart) {
      dailyUsers.add(log.user_id);
    }
    if (ts >= weekStart) {
      weeklyUsers.add(log.user_id);
    }
    if (ts >= monthStart) {
      monthlyUsers.add(log.user_id);
    }
    if (ts >= dayStart) {
      const key = log.resource?.trim() || "unknown";
      featureCounts.set(key, (featureCounts.get(key) ?? 0) + 1);
      const sessions = sessionsByUser.get(log.user_id) ?? [];
      sessions.push(ts);
      sessionsByUser.set(log.user_id, sessions);
    }
  }

  let totalSessionMinutes = 0;
  let sessionCount = 0;
  for (const timestamps of sessionsByUser.values()) {
    if (timestamps.length === 0) {
      continue;
    }
    const sorted = timestamps.slice().sort((a, b) => a - b);
    const spanMinutes = Math.min((sorted[sorted.length - 1] - sorted[0]) / 60_000, 240);
    totalSessionMinutes += Math.max(spanMinutes, 1);
    sessionCount += 1;
  }

  const mostUsedPlatformFeature =
    Array.from(featureCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "No activity yet";

  return {
    dau: dailyUsers.size,
    wau: weeklyUsers.size,
    mau: monthlyUsers.size,
    averageSessionDurationMinutes: sessionCount > 0 ? Number((totalSessionMinutes / sessionCount).toFixed(1)) : 0,
    mostUsedPlatformFeature,
  };
}

function buildRevenueMetrics(subscriptions: SubscriptionRow[]) {
  const now = Date.now();
  const trialCutoff = new Date();
  trialCutoff.setDate(trialCutoff.getDate() + 3);
  const trialCutoffMs = trialCutoff.getTime();

  const activePaid = subscriptions.filter((item) => item.status === "active" && item.plan_type !== "trial");
  const trialRows = subscriptions.filter((item) => item.status === "trial" || item.plan_type === "trial");
  const cancelledRows = subscriptions.filter((item) => item.status === "cancelled");

  const mrrInr = activePaid.reduce((sum, item) => sum + getMonthlyPlanValue(item.plan_type), 0);
  const upcomingTrialExpirations = trialRows.filter((item) => {
    const trialEnds = item.trial_ends_at ?? item.ends_at;
    if (!trialEnds) {
      return false;
    }
    const ts = new Date(trialEnds).getTime();
    return ts >= now && ts <= trialCutoffMs;
  }).length;

  const trialCompanyIds = new Set(trialRows.map((item) => item.company_id));
  const paidCompanyIds = new Set(activePaid.map((item) => item.company_id));
  const cancelledCompanyIds = new Set(cancelledRows.map((item) => item.company_id));
  const paidEverCompanyIds = new Set(
    subscriptions
      .filter((item) => item.plan_type !== "trial" && ["active", "cancelled", "expired", "past_due"].includes(item.status))
      .map((item) => item.company_id),
  );

  return {
    mrrInr: Number(mrrInr.toFixed(2)),
    activeSubscriptions: activePaid.length,
    trialUsers: trialCompanyIds.size,
    cancelledSubscriptions: cancelledCompanyIds.size,
    upcomingTrialExpirations,
    trialCompanyIds,
    paidCompanyIds,
    paidEverCompanyIds,
    cancelledCompanyIds,
  };
}

function buildApiMetrics(aiUsageLogs: AiUsageRow[]) {
  const dayStart = new Date(startOfDay()).getTime();
  const requestsToday = {
    groq: 0,
    gemini: 0,
    anthropic: 0,
    openai: 0,
    other: 0,
  };
  let estimatedCostUsdToday = 0;
  let estimatedCostUsdTotal = 0;
  let failedToday = 0;

  for (const log of aiUsageLogs) {
    const provider = normalizeProvider(log.provider);
    estimatedCostUsdTotal += asNumber(log.estimated_cost_usd);
    const isToday = new Date(log.created_at).getTime() >= dayStart;
    if (!isToday) {
      continue;
    }
    requestsToday[provider] += 1;
    estimatedCostUsdToday += asNumber(log.estimated_cost_usd);
    if (log.status === "failed") {
      failedToday += 1;
    }
  }

  return {
    requestsToday,
    estimatedCostUsdToday: Number(estimatedCostUsdToday.toFixed(4)),
    estimatedCostUsdTotal: Number(estimatedCostUsdTotal.toFixed(4)),
    failedToday,
  };
}

function buildPerformanceMetrics(users: UserRow[], auditLogs: AuditLogRow[], revenueMetrics: ReturnType<typeof buildRevenueMetrics>) {
  const newUsersToday = users.filter((item) => item.created_at >= startOfDay()).length;
  const retained = revenueMetrics.trialCompanyIds.size > 0
    ? (revenueMetrics.paidCompanyIds.size / revenueMetrics.trialCompanyIds.size) * 100
    : 0;
  const churn = revenueMetrics.paidEverCompanyIds.size > 0
    ? (revenueMetrics.cancelledCompanyIds.size / revenueMetrics.paidEverCompanyIds.size) * 100
    : 0;

  const analytics = buildSessionMetrics(auditLogs);
  const userRetentionPercentage = analytics.mau > 0 ? (analytics.wau / analytics.mau) * 100 : 0;

  return {
    newUsersToday,
    trialToPaidConversionRate: Number(retained.toFixed(2)),
    customerChurnRate: Number(churn.toFixed(2)),
    userRetentionPercentage: Number(userRetentionPercentage.toFixed(2)),
  };
}

function buildActivityFeed(params: {
  users: UserRow[];
  companies: CompanyRow[];
  aiAgents: AiAgentRow[];
  legacyEmployees: LegacyEmployeeRow[];
  inboxConversations: InboxConversationRow[];
  legacyConversations: ConversationRow[];
  companyMap: Map<string, CompanyRow>;
}) {
  const items: FounderOverview["activityFeed"] = [];

  for (const user of params.users.slice(0, 12)) {
    items.push({
      id: `user:${user.id}`,
      type: "user_signup",
      label: `New user signup: ${user.email ?? user.id}`,
      companyName: user.company_id ? formatCompanyName(params.companyMap.get(user.company_id)) : null,
      createdAt: user.created_at,
    });
  }

  for (const company of params.companies.slice(0, 12)) {
    items.push({
      id: `company:${company.id}`,
      type: "company_created",
      label: `Company created: ${formatCompanyName(company)}`,
      companyName: formatCompanyName(company),
      createdAt: company.created_at,
    });
  }

  const employees = params.aiAgents.length > 0
    ? params.aiAgents.map((agent) => ({
        id: agent.id,
        company_id: agent.company_id,
        created_at: agent.created_at,
        role: (agent.role_key ?? "custom").toLowerCase(),
      }))
    : params.legacyEmployees.map((employee) => ({
        id: employee.id,
        company_id: employee.company_id,
        created_at: employee.created_at,
        role: (employee.role ?? "custom").toLowerCase(),
      }));

  for (const employee of employees.slice(0, 12)) {
    items.push({
      id: `employee:${employee.id}`,
      type: "employee_hired",
      label: `AI employee hired: ${employee.role.toUpperCase()}`,
      companyName: formatCompanyName(params.companyMap.get(employee.company_id)),
      createdAt: employee.created_at,
    });
  }

  const conversations = params.inboxConversations.length > 0
    ? params.inboxConversations.map((row) => ({
        id: row.id,
        company_id: row.company_id,
        created_at: row.created_at,
        channel: row.channel,
      }))
    : params.legacyConversations.map((row) => ({
        id: row.id,
        company_id: row.company_id,
        created_at: row.created_at,
        channel: row.platform ?? "webchat",
      }));

  for (const conversation of conversations.slice(0, 12)) {
    items.push({
      id: `conversation:${conversation.id}`,
      type: "conversation_started",
      label: `Conversation started on ${conversation.channel}`,
      companyName: formatCompanyName(params.companyMap.get(conversation.company_id)),
      createdAt: conversation.created_at,
    });
  }

  return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 40);
}

function buildAlerts(params: {
  aiUsageLogs: AiUsageRow[];
  auditLogs: AuditLogRow[];
  supportTickets: SupportTicketRow[];
}) {
  const alerts: FounderOverview["alerts"] = [];
  const dayStart = new Date(startOfDay()).getTime();

  for (const log of params.aiUsageLogs) {
    if (log.status !== "failed" || new Date(log.created_at).getTime() < dayStart) {
      continue;
    }
    alerts.push({
      id: `ai:${log.id}`,
      level: "warning",
      source: "AI API",
      title: `${log.provider} request failed`,
      detail: log.error_message || `${log.model} failed during provider call.`,
      createdAt: log.created_at,
    });
  }

  const alertPatterns = [
    { matcher: /(payment|razorpay).*(fail|error|declin|webhook)/i, source: "Payments", level: "critical" as const },
    { matcher: /(auth|login).*(fail|error|invalid|expired)/i, source: "Authentication", level: "warning" as const },
    { matcher: /(integration|meta|telegram|instagram|whatsapp|webhook).*(fail|error|timeout|disconnect|invalid)/i, source: "Integrations", level: "warning" as const },
    { matcher: /(downtime|unavailable|outage)/i, source: "System", level: "critical" as const },
  ];

  for (const log of params.auditLogs) {
    const haystack = `${log.action} ${log.resource} ${JSON.stringify(log.details ?? {})}`;
    const match = alertPatterns.find((pattern) => pattern.matcher.test(haystack));
    if (!match) {
      continue;
    }
    alerts.push({
      id: `audit:${log.id}`,
      level: match.level,
      source: match.source,
      title: `${log.action.replace(/_/g, " ")} | ${log.resource.replace(/_/g, " ")}`,
      detail: haystack.slice(0, 180),
      createdAt: log.created_at,
    });
  }

  for (const ticket of params.supportTickets) {
    alerts.push({
      id: `ticket:${ticket.id}`,
      level: ticket.category === "technical" || ticket.category === "integration" ? "warning" : "info",
      source: "Support",
      title: `${ticket.category} ticket is ${ticket.status}`,
      detail: ticket.subject,
      createdAt: ticket.created_at,
    });
  }

  return alerts
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 25);
}

function buildLiveConversations(params: {
  inboxConversations: InboxConversationRow[];
  inboxMessages: InboxMessageRow[];
  contacts: ContactRow[];
  aiAgents: AiAgentRow[];
  legacyConversations: ConversationRow[];
  legacyEmployees: LegacyEmployeeRow[];
  companyMap: Map<string, CompanyRow>;
}) {
  if (params.inboxConversations.length > 0) {
    const contactMap = new Map(params.contacts.map((item) => [item.id, item]));
    const agentMap = new Map(params.aiAgents.map((item) => [item.id, item]));
    const groupedMessages = new Map<string, InboxMessageRow[]>();
    for (const message of params.inboxMessages) {
      const bucket = groupedMessages.get(message.conversation_id) ?? [];
      bucket.push(message);
      groupedMessages.set(message.conversation_id, bucket);
    }

    return params.inboxConversations
      .map((conversation) => {
        const messages = (groupedMessages.get(conversation.id) ?? []).sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
        const latestIncoming = messages.find((item) => item.direction === "incoming");
        const latestOutgoing = messages.find((item) => item.direction === "outgoing" && item.sender_type === "ai");
        if (!latestIncoming && !latestOutgoing) {
          return null;
        }
        const agent = conversation.assigned_ai_employee ? agentMap.get(conversation.assigned_ai_employee) : null;
        const employeeRole = (agent?.role_key ?? "custom").toLowerCase() as "sales" | "support" | "hr" | "custom";
        const contact = conversation.contact_id ? contactMap.get(conversation.contact_id) : null;
        return {
          id: conversation.id,
          companyName: formatCompanyName(params.companyMap.get(conversation.company_id)),
          employeeRole,
          employeeLabel: agent?.role_label ?? agent?.display_name ?? employeeRole.toUpperCase(),
          customerLabel: contact?.name || contact?.phone || contact?.email || "Unknown customer",
          customerMessage: latestIncoming ? decodeMessage(latestIncoming) : "No customer message yet",
          aiResponse: latestOutgoing ? decodeMessage(latestOutgoing) : "No AI response yet",
          channel: conversation.channel,
          timestamp: latestIncoming?.created_at ?? latestOutgoing?.created_at ?? conversation.updated_at,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 40);
  }

  const employeeMap = new Map(params.legacyEmployees.map((item) => [item.id, item]));
  const grouped = new Map<string, ConversationRow[]>();
  for (const row of params.legacyConversations) {
    const key = `${row.company_id}:${row.platform ?? "webchat"}:${row.customer_identifier ?? row.id}`;
    const bucket = grouped.get(key) ?? [];
    bucket.push(row);
    grouped.set(key, bucket);
  }

  return Array.from(grouped.entries())
    .map(([key, rows]) => {
      const sorted = rows.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      const latestUser = sorted.find((row) => row.sender === "user");
      const latestAi = sorted.find((row) => row.sender === "ai");
      const first = sorted[0];
      const employee = first?.employee_id ? employeeMap.get(first.employee_id) : null;
      return {
        id: key,
        companyName: formatCompanyName(params.companyMap.get(first.company_id)),
        employeeRole: ((employee?.role ?? "custom").toLowerCase() as "sales" | "support" | "hr" | "custom"),
        employeeLabel: employee?.role ? `${employee.role.toUpperCase()} AI` : "Custom AI",
        customerLabel: latestUser?.customer_identifier ?? "Unknown customer",
        customerMessage: latestUser?.message ?? "No customer message yet",
        aiResponse: latestAi?.message ?? "No AI response yet",
        channel: first.platform ?? "webchat",
        timestamp: latestUser?.created_at ?? latestAi?.created_at ?? first.created_at,
      };
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 40);
}

function buildCompanyActivity(params: {
  companies: CompanyRow[];
  aiAgents: AiAgentRow[];
  legacyEmployees: LegacyEmployeeRow[];
  integrations: IntegrationRow[];
  conversationsToday: Map<string, number>;
  latestSubscriptionByCompany: Map<string, SubscriptionRow>;
}) {
  const aiCounts = new Map<string, number>();
  const channelCounts = new Map<string, number>();

  if (params.aiAgents.length > 0) {
    for (const agent of params.aiAgents) {
      aiCounts.set(agent.company_id, (aiCounts.get(agent.company_id) ?? 0) + 1);
    }
  } else {
    for (const employee of params.legacyEmployees) {
      aiCounts.set(employee.company_id, (aiCounts.get(employee.company_id) ?? 0) + 1);
    }
  }

  for (const integration of params.integrations) {
    if (!integration.is_active) {
      continue;
    }
    channelCounts.set(integration.company_id, (channelCounts.get(integration.company_id) ?? 0) + 1);
  }

  return params.companies.map((company) => {
    const subscription = params.latestSubscriptionByCompany.get(company.id);
    const conversationsToday = params.conversationsToday.get(company.id) ?? 0;
    const aiEmployeesHired = aiCounts.get(company.id) ?? 0;
    const channelsConnected = channelCounts.get(company.id) ?? 0;
    return {
      id: company.id,
      companyName: formatCompanyName(company),
      signupDate: company.created_at,
      aiEmployeesHired,
      channelsConnected,
      conversationsToday,
      subscriptionPlan: subscription?.plan_type ?? "trial",
      activityScore: conversationsToday * 3 + aiEmployeesHired * 2 + channelsConnected,
    };
  });
}

export async function buildFounderOverview() {
  const todayStartIso = startOfDay();
  const recentCutoffIso = startOfDay(-6);

  const [
    users,
    companies,
    subscriptions,
    aiAgents,
    legacyEmployees,
    integrations,
    conversations,
    inboxConversations,
    inboxMessages,
    contacts,
    auditLogs,
    aiUsageLogs,
    supportTickets,
  ] = await Promise.all([
    optionalSelect<UserRow>("users", "id,email,company_id,created_at", (query) => query.order("created_at", { ascending: false }).limit(5000)),
    optionalSelect<CompanyRow>("companies", "id,company_name,name,created_at", (query) => query.order("created_at", { ascending: false }).limit(3000)),
    optionalSelect<SubscriptionRow>("subscriptions", "id,company_id,plan_type,status,created_at,trial_ends_at,ends_at", (query) => query.order("created_at", { ascending: false }).limit(8000)),
    optionalSelect<AiAgentRow>(
      "ai_agents",
      "id,company_id,role_key,role_label,display_name,status,is_active,created_at",
      (query) => query.order("created_at", { ascending: false }).limit(8000),
    ),
    optionalSelect<LegacyEmployeeRow>("employees", "id,company_id,role,is_active,created_at", (query) => query.order("created_at", { ascending: false }).limit(8000)),
    optionalSelect<IntegrationRow>("integrations", "company_id,platform,is_active", (query) => query.limit(5000)),
    optionalSelect<ConversationRow>(
      "conversations",
      "id,company_id,employee_id,platform,customer_identifier,message,sender,created_at",
      (query) => query.order("created_at", { ascending: false }).limit(12000),
    ),
    optionalSelect<InboxConversationRow>(
      "inbox_conversations",
      "id,company_id,contact_id,channel,assigned_ai_employee,status,updated_at,created_at",
      (query) => query.order("updated_at", { ascending: false }).limit(4000),
    ),
    optionalSelect<InboxMessageRow>(
      "inbox_messages",
      "id,conversation_id,direction,sender_type,content,content_ciphertext,created_at",
      (query) => query.order("created_at", { ascending: false }).limit(12000),
    ),
    optionalSelect<ContactRow>("crm_contacts", "id,company_id,name,phone,email", (query) => query.order("updated_at", { ascending: false }).limit(4000)),
    optionalSelect<AuditLogRow>(
      "audit_logs",
      "id,company_id,user_id,action,resource,details,created_at",
      (query) => query.gte("created_at", recentCutoffIso).order("created_at", { ascending: false }).limit(12000),
    ),
    optionalSelect<AiUsageRow>(
      "ai_usage_logs",
      "id,company_id,provider,model,status,estimated_cost_usd,error_message,created_at",
      (query) => query.gte("created_at", recentCutoffIso).order("created_at", { ascending: false }).limit(12000),
    ),
    optionalSelect<SupportTicketRow>(
      "support_tickets",
      "id,company_id,category,status,subject,created_at",
      (query) => query.in("status", ["open", "in_progress"]).order("created_at", { ascending: false }).limit(300),
    ),
  ]);

  const companyMap = new Map(companies.map((company) => [company.id, company]));
  const activeCompaniesToday = new Set<string>();
  const conversationsTodayByCompany = new Map<string, number>();

  if (inboxConversations.length > 0) {
    for (const conversation of inboxConversations) {
      if (conversation.updated_at >= todayStartIso) {
        activeCompaniesToday.add(conversation.company_id);
      }
      if (conversation.created_at >= todayStartIso) {
        conversationsTodayByCompany.set(
          conversation.company_id,
          (conversationsTodayByCompany.get(conversation.company_id) ?? 0) + 1,
        );
      }
    }
  } else {
    for (const conversation of conversations) {
      if (conversation.created_at >= todayStartIso) {
        activeCompaniesToday.add(conversation.company_id);
        conversationsTodayByCompany.set(
          conversation.company_id,
          (conversationsTodayByCompany.get(conversation.company_id) ?? 0) + 1,
        );
      }
    }
  }

  for (const log of auditLogs) {
    if (log.company_id && log.created_at >= todayStartIso) {
      activeCompaniesToday.add(log.company_id);
    }
  }

  const overview = {
    totalUsers: users.length,
    totalCompanies: companies.length,
    activeCompaniesToday: activeCompaniesToday.size,
    activeAiEmployees:
      aiAgents.length > 0
        ? aiAgents.filter((item) => item.is_active && item.status !== "offline").length
        : legacyEmployees.filter((item) => item.is_active).length,
    totalConversationsToday: Array.from(conversationsTodayByCompany.values()).reduce((sum, value) => sum + value, 0),
    newSignupsToday: users.filter((item) => item.created_at >= todayStartIso).length,
  };

  const revenueMetrics = buildRevenueMetrics(subscriptions);
  const apiUsage = buildApiMetrics(aiUsageLogs);
  const userAnalytics = buildSessionMetrics(auditLogs);
  const performance = buildPerformanceMetrics(users, auditLogs, revenueMetrics);

  const latestSubscriptionByCompany = new Map<string, SubscriptionRow>();
  for (const subscription of subscriptions) {
    if (!latestSubscriptionByCompany.has(subscription.company_id)) {
      latestSubscriptionByCompany.set(subscription.company_id, subscription);
    }
  }

  const activityFeed = buildActivityFeed({
    users,
    companies,
    aiAgents,
    legacyEmployees,
    inboxConversations,
    legacyConversations: conversations,
    companyMap,
  });

  const liveConversations = buildLiveConversations({
    inboxConversations,
    inboxMessages,
    contacts,
    aiAgents,
    legacyConversations: conversations,
    legacyEmployees,
    companyMap,
  });

  const companyActivity = buildCompanyActivity({
    companies,
    aiAgents,
    legacyEmployees,
    integrations,
    conversationsToday: conversationsTodayByCompany,
    latestSubscriptionByCompany,
  });

  const alerts = buildAlerts({
    aiUsageLogs,
    auditLogs,
    supportTickets,
  });

  return {
    overview,
    revenue: {
      mrrInr: revenueMetrics.mrrInr,
      activeSubscriptions: revenueMetrics.activeSubscriptions,
      trialUsers: revenueMetrics.trialUsers,
      cancelledSubscriptions: revenueMetrics.cancelledSubscriptions,
      upcomingTrialExpirations: revenueMetrics.upcomingTrialExpirations,
    },
    apiUsage,
    userAnalytics,
    performance,
    alerts,
    activityFeed,
    liveConversations,
    companies: companyActivity,
  } satisfies FounderOverview;
}
