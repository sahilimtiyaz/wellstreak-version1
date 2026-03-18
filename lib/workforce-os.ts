import crypto from "node:crypto";
import type { AiOptimizationMode } from "@/lib/ai-router";
import {
  buildLanguageReplyDirective,
  detectConversationLanguage,
  type ConversationLanguage,
} from "@/lib/conversation-language";
import { buildManagerDirectiveRuntimeBrief } from "@/lib/manager-directives";
import { resolveNicheProfile, resolveNicheKey, type NicheKey } from "@/lib/niche-intelligence";
import type { EmployeeRole, IntegrationPlatform } from "@/lib/types";

export type WorkforceRole = EmployeeRole | "custom";

export type WorkforceTrainingBlock = {
  knowledge_type: string;
  content: string;
};

export type WorkforceHistoryMessage = {
  sender: "user" | "ai";
  message: string;
  createdAt?: string;
};

export type CompressedContextMemory = {
  summary: string;
  recentMessages: WorkforceHistoryMessage[];
  keywords: string[];
  openQuestions: string[];
};

type RiskLevel = "low" | "medium" | "high";
type ComplexityLevel = "low" | "medium" | "high";
type PrimaryIntent =
  | "sales_inquiry"
  | "pricing_request"
  | "product_information"
  | "customer_support_issue"
  | "complaint"
  | "hiring_inquiry"
  | "partnership_request"
  | "general_inquiry";

type ObjectiveProfile = {
  role: WorkforceRole;
  objectiveTitle: string;
  primaryObjective: string;
  secondaryObjective: string;
  kpis: string[];
  workflow: string[];
};

type SalesScoreBreakdown = {
  budgetClarity: number;
  urgency: number;
  authority: number;
  engagementDepth: number;
  industryFit: number;
};

type HrScoreBreakdown = {
  experienceRelevance: number;
  skillMatch: number;
  locationFit: number;
  salaryAlignment: number;
  availability: number;
};

type SupportCategory = "billing" | "technical" | "delivery" | "refund" | "general";
type SupportPriority = "low" | "medium" | "high";

type SalesAnalysis = {
  totalScore: number;
  status: "hot" | "warm" | "cold";
  closeProbability: number;
  detectedDealValue: number;
  expectedRevenue: number;
  objectionTypes: string[];
  breakdown: SalesScoreBreakdown;
};

type HrAnalysis = {
  totalScore: number;
  status: "shortlisted" | "review" | "rejected";
  breakdown: HrScoreBreakdown;
  calendarSlotSuggestions: string[];
  onboardingChecklist: string[];
  candidateProfile: Record<string, unknown>;
};

type SupportAnalysis = {
  category: SupportCategory;
  priority: SupportPriority;
  sentimentScore: number;
  satisfactionRisk: RiskLevel;
  issueSummary: string;
};

type IntentSignals = {
  buyingIntent: number;
  frustration: number;
  urgency: number;
  authority: number;
  budgetSignal: number;
};

export type SupportTicketDraft = {
  shouldCreate: boolean;
  category: "general" | "billing" | "technical" | "onboarding" | "integration";
  subject: string;
  message: string;
  priority: SupportPriority;
  sentimentScore: number;
};

type FollowUpStep = {
  afterHours: number;
  goal: string;
  messageFrame: string;
};

type ConversationStage = "greeting" | "qualification" | "solution" | "decision" | "follow_up";
type WorkforceAction =
  | "ask_business_type"
  | "ask_budget"
  | "ask_location"
  | "offer_demo"
  | "share_pricing"
  | "schedule_meeting"
  | "suggest_property"
  | "schedule_visit"
  | "follow_up"
  | "request_order_id"
  | "track_shipment"
  | "diagnose_issue"
  | "suggest_solution"
  | "handle_refund"
  | "escalate_to_human"
  | "ask_experience"
  | "ask_expected_salary"
  | "shortlist_candidate"
  | "reject_candidate"
  | "clarify_need";

type CollaborationHandoff = {
  fromRole: WorkforceRole;
  toRole: WorkforceRole | "operations";
  reason: string;
  priority: "normal" | "high";
};

export type WorkforceAnalysis = {
  objective: ObjectiveProfile;
  workspaceIdentity: {
    companyName: string;
    industry: string;
    niche: NicheKey;
    services: string[];
    roleTitle: string;
  };
  nicheProfile: {
    key: NicheKey;
    label: string;
    summary: string;
    tone: string;
    goals: string[];
    baselineKnowledge: string[];
    commonIntentPatterns: string[];
    openingQuestion: string;
    flow: string[];
    commonQuestions: string[];
    allowedActions: string[];
  };
  primaryIntent: PrimaryIntent;
  conversationStage: ConversationStage;
  nextAction: WorkforceAction;
  conversationLanguage: ConversationLanguage;
  complexity: ComplexityLevel;
  riskLevel: RiskLevel;
  riskReasons: string[];
  shouldEscalate: boolean;
  policyIntent: boolean;
  sentimentScore: number;
  industryTone: string;
  intentSignals: IntentSignals;
  strategicFocus: string[];
  managerDirectiveApplied: boolean;
  brainScopeKey: string;
  modelMode: AiOptimizationMode;
  sales: SalesAnalysis | null;
  hr: HrAnalysis | null;
  support: SupportAnalysis | null;
  followUpPlan: FollowUpStep[];
  collaboration: CollaborationHandoff | null;
  productivityImpact: {
    timeSavedMinutes: number;
    workloadReducedPercent: number;
    revenueInfluenced: number;
    estimatedCostSaved: number;
  };
  knowledgeSignals: {
    indexedBlocks: number;
    retrievedBlocks: number;
    embeddingDimensions: number;
  };
  knowledgeSnapshots: Array<{
    key: string;
    knowledgeType: string;
    vector: number[];
  }>;
  supportTicket: SupportTicketDraft | null;
  memoryState: {
    customerName: string | null;
    customerGoal: string | null;
    conversationStage: ConversationStage;
    interestLevel: "low" | "medium" | "high";
    budget: string | null;
    previousQuestions: string[];
    decisionStatus: string;
  };
  learningSignals: {
    workspacePatternsUsed: number;
    managerCorrectionsUsed: number;
    bestResponseCandidates: number;
    employeeScore: number;
    recentOutcome: string;
  };
};

export type WorkforceExecutionPlan = {
  systemPrompt: string;
  userPrompt: string;
  modeOverride: AiOptimizationMode;
  analysis: WorkforceAnalysis;
  extractedLeadProfile: Record<string, unknown> | null;
  extractedCandidateProfile: Record<string, unknown> | null;
};

type ExecutionInput = {
  companyId?: string;
  role: WorkforceRole;
  companyName: string;
  industry?: string | null;
  platform: IntegrationPlatform;
  tone: string;
  userMessage: string;
  customerIdentifier: string;
  systemPrompt?: string | null;
  training: WorkforceTrainingBlock[];
  history: WorkforceHistoryMessage[];
  existingBehaviorRules?: Record<string, unknown> | null;
  mode?: "live" | "coach" | "test";
};

type FeedbackInput = {
  companyId?: string;
  role: WorkforceRole;
  customerIdentifier: string;
  userMessage: string;
  aiResponse: string;
  analysis: WorkforceAnalysis;
  existingBehaviorRules?: Record<string, unknown> | null;
  mode?: "live" | "coach" | "test";
};

const NEGATIVE_WORDS = [
  "angry",
  "worst",
  "bad",
  "frustrated",
  "useless",
  "refund",
  "scam",
  "fraud",
  "complaint",
  "disappointed",
  "terrible",
];

const POSITIVE_WORDS = [
  "great",
  "good",
  "thanks",
  "perfect",
  "awesome",
  "helpful",
  "resolved",
  "booked",
  "confirmed",
  "excellent",
];

const HIGH_RISK_WORDS = [
  "legal",
  "court",
  "fraud",
  "scam",
  "police",
  "abuse",
  "threat",
  "chargeback",
  "lawsuit",
  "consumer court",
];

const INDUSTRY_TONE_MAP: Record<string, string> = {
  "real estate": "Aggressive qualification with concise financial readiness checks.",
  healthcare: "Compliance-aware tone with careful medical and privacy boundaries.",
  education: "Advisory and supportive tone focused on clarity and trust.",
  luxury: "Premium consultative tone with high-touch trust framing.",
};

const HR_ONBOARDING_CHECKLIST = [
  "Aadhaar",
  "PAN",
  "Bank details",
  "Signed agreement",
];

const BUYING_INTENT_WORDS = [
  "buy",
  "purchase",
  "subscribe",
  "sign up",
  "start today",
  "book demo",
  "pricing",
  "proposal",
  "contract",
];

const URGENCY_WORDS = [
  "asap",
  "urgent",
  "today",
  "now",
  "immediately",
  "this week",
  "deadline",
];

const AUTHORITY_WORDS = [
  "founder",
  "owner",
  "director",
  "decision maker",
  "final call",
  "head of",
  "i approve",
];

const BUDGET_WORDS = [
  "budget",
  "price",
  "cost",
  "inr",
  "rs",
  "usd",
  "monthly",
  "yearly",
];

const MANAGER_INSTRUCTION_PATTERNS = [
  "from now on",
  "going forward",
  "focus on",
  "prioritize",
  "avoid",
  "always",
  "never",
  "do not",
  "only",
  "strictly",
];

const INTERNAL_DISCLOSURE_PATTERNS = [
  "you've initiated a conversation",
  "given the objective",
  "primary objective",
  "secondary objective",
  "kpi",
  "runtime analysis",
  "to proceed",
  "as outlined",
  "objective engine",
  "long-term memory snapshot",
];

const CONTEXT_STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "this",
  "that",
  "from",
  "your",
  "have",
  "will",
  "what",
  "when",
  "where",
  "which",
  "about",
  "just",
  "into",
  "want",
  "need",
  "please",
  "would",
  "could",
  "should",
  "their",
  "there",
  "then",
  "than",
  "them",
  "they",
  "you",
  "are",
  "can",
  "our",
  "its",
  "was",
  "were",
  "has",
  "had",
  "not",
]);

const LITE_EMBEDDING_DIMENSIONS = 24;

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function safeObject(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {} as Record<string, unknown>;
  }
  return value as Record<string, unknown>;
}

function normalizeText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function sanitizeMemoryKeyPart(value: string) {
  return value.toLowerCase().trim();
}

function buildScopedMemoryKey(params: {
  companyId?: string;
  companyName: string;
  role: WorkforceRole;
  customerIdentifier: string;
}) {
  const salt = process.env.INTEGRATION_ENCRYPTION_KEY || "wellstreak-memory-salt";
  const raw = [
    params.companyId || params.companyName,
    params.role,
    sanitizeMemoryKeyPart(params.customerIdentifier),
  ].join("|");
  return crypto.createHmac("sha256", salt).update(raw).digest("hex");
}

function hashText(text: string) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

function getMemoryEncryptionKey() {
  const keySource = process.env.INTEGRATION_ENCRYPTION_KEY || "wellstreak-memory-encryption-key";
  return crypto.createHash("sha256").update(keySource).digest();
}

function encryptMemoryPayload(payload: unknown) {
  try {
    const serialized = JSON.stringify(payload);
    if (!serialized) {
      return "";
    }
    const key = getMemoryEncryptionKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(serialized, "utf8"), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
  } catch {
    return "";
  }
}

function decryptMemoryPayload<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string" || !value.startsWith("v1:")) {
    return fallback;
  }
  const parts = value.split(":");
  if (parts.length !== 4) {
    return fallback;
  }
  try {
    const key = getMemoryEncryptionKey();
    const iv = Buffer.from(parts[1], "base64");
    const tag = Buffer.from(parts[2], "base64");
    const ciphertext = Buffer.from(parts[3], "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    return JSON.parse(decrypted) as T;
  } catch {
    return fallback;
  }
}

function toLiteEmbedding(text: string, dimensions = LITE_EMBEDDING_DIMENSIONS) {
  const normalized = normalizeText(text.toLowerCase());
  if (!normalized) {
    return Array.from({ length: dimensions }, () => 0);
  }
  const vector = Array.from({ length: dimensions }, () => 0);
  const terms = normalized.split(/\s+/).filter(Boolean);
  terms.forEach((term) => {
    const digest = crypto.createHash("sha256").update(term).digest();
    const index = digest[0] % dimensions;
    const sign = digest[1] % 2 === 0 ? 1 : -1;
    vector[index] += sign * (1 + (term.length % 5) * 0.15);
  });
  const magnitude = Math.sqrt(vector.reduce((sum, current) => sum + current * current, 0));
  if (magnitude === 0) {
    return vector;
  }
  return vector.map((value) => Number((value / magnitude).toFixed(6)));
}

function cosineSimilarity(a: number[], b: number[]) {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) {
    return 0;
  }
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let index = 0; index < a.length; index += 1) {
    dot += a[index] * b[index];
    magA += a[index] * a[index];
    magB += b[index] * b[index];
  }
  if (magA === 0 || magB === 0) {
    return 0;
  }
  return dot / Math.sqrt(magA * magB);
}

function extractKeywordsFromText(text: string, limit = 8) {
  const frequencies = new Map<string, number>();
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 3 && !CONTEXT_STOPWORDS.has(token))
    .forEach((token) => {
      frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
    });
  return [...frequencies.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, limit)
    .map(([token]) => token);
}

function compressContextBundle(messages: WorkforceHistoryMessage[]): CompressedContextMemory {
  const recentMessages = messages
    .slice(-5)
    .map((item) => ({
      sender: item.sender,
      message: normalizeText(item.message).slice(0, 260),
      createdAt: item.createdAt,
    }))
    .filter((item) => item.message.length > 0);

  if (recentMessages.length === 0) {
    return {
      summary: "No prior conversation context.",
      recentMessages: [],
      keywords: [],
      openQuestions: [],
    };
  }

  const joined = recentMessages.map((item) => item.message).join(" ");
  const keywords = extractKeywordsFromText(joined, 8);
  const openQuestions = recentMessages
    .map((item) => item.message)
    .filter((item) => item.includes("?"))
    .slice(-2)
    .map((item) => item.replace(/\s+/g, " ").trim());
  const latestUser = [...recentMessages].reverse().find((item) => item.sender === "user")?.message;

  const summaryParts = [
    latestUser ? `Latest user intent: ${latestUser}.` : "",
    keywords.length > 0 ? `Key topics: ${keywords.join(", ")}.` : "",
    openQuestions.length > 0 ? `Open clarifications: ${openQuestions.join(" | ")}.` : "",
  ].filter(Boolean);

  return {
    summary: summaryParts.join(" "),
    recentMessages,
    keywords,
    openQuestions,
  };
}

export function compressContext(messages: WorkforceHistoryMessage[]) {
  return compressContextBundle(messages).summary;
}

function readShortTermMemory(customerMemory: Record<string, unknown>) {
  const encrypted = customerMemory.short_term_memory_encrypted;
  return decryptMemoryPayload<CompressedContextMemory | null>(encrypted, null);
}

function isAggregateOptimizationAllowed(existing: Record<string, unknown>) {
  const requireConsent = String(process.env.AI_OPTIMIZATION_REQUIRE_CONSENT ?? "false").toLowerCase() === "true";
  if (!requireConsent) {
    return true;
  }
  const consent = safeObject(existing.consent_preferences);
  if (typeof consent.ai_optimization === "boolean") {
    return consent.ai_optimization;
  }
  return existing.optimization_consent === true;
}

function inferIntentSignals(message: string, sentimentScore: number): IntentSignals {
  const normalized = message.toLowerCase();
  const scoreByTerms = (terms: string[], base = 0.22) =>
    clamp(terms.reduce((sum, term) => sum + (normalized.includes(term) ? base : 0), 0), 0, 1);

  const buyingIntent = scoreByTerms(BUYING_INTENT_WORDS, 0.24);
  const urgency = clamp(scoreByTerms(URGENCY_WORDS, 0.26), 0, 1);
  const authority = clamp(scoreByTerms(AUTHORITY_WORDS, 0.24), 0, 1);
  const budgetSignal = clamp(scoreByTerms(BUDGET_WORDS, 0.2), 0, 1);
  const frustration = clamp(Math.abs(Math.min(sentimentScore, 0)), 0, 1);

  return {
    buyingIntent,
    frustration,
    urgency,
    authority,
    budgetSignal,
  };
}

function detectPrimaryIntent(params: {
  message: string;
  role: WorkforceRole;
  sentimentScore: number;
}): PrimaryIntent {
  const normalized = params.message.toLowerCase();

  if (messageContainsAny(normalized, ["partner", "partnership", "collaboration", "reseller", "affiliate"])) {
    return "partnership_request";
  }

  if (
    params.role === "hr" ||
    messageContainsAny(normalized, ["job", "career", "apply", "application", "resume", "cv", "interview", "hiring"])
  ) {
    return "hiring_inquiry";
  }

  if (
    params.sentimentScore <= -0.35 ||
    messageContainsAny(normalized, ["complaint", "worst", "bad service", "angry", "refund", "cancel", "fraud"])
  ) {
    return "complaint";
  }

  if (
    params.role === "support" ||
    messageContainsAny(normalized, ["issue", "problem", "error", "not working", "support", "order id", "ticket", "delivery"])
  ) {
    return "customer_support_issue";
  }

  if (messageContainsAny(normalized, ["price", "pricing", "cost", "charges", "quote", "plan"])) {
    return "pricing_request";
  }

  if (messageContainsAny(normalized, ["feature", "service", "product", "what do you offer", "solution", "demo"])) {
    return "product_information";
  }

  if (
    params.role === "sales" ||
    messageContainsAny(normalized, ["buy", "purchase", "subscribe", "sign up", "get started"])
  ) {
    return "sales_inquiry";
  }

  return "general_inquiry";
}

function inferStrategicFocus(params: {
  role: WorkforceRole;
  intentSignals: IntentSignals;
  sentimentScore: number;
  sales: SalesAnalysis | null;
  hr: HrAnalysis | null;
  support: SupportAnalysis | null;
}) {
  const focus: string[] = [];
  if (params.role === "sales") {
    if ((params.sales?.totalScore ?? 0) >= 70 || params.intentSignals.buyingIntent >= 0.5) {
      focus.push("Move to high-confidence close with one concrete commitment.");
    } else {
      focus.push("Increase qualification depth before advancing the deal.");
    }
    if (params.intentSignals.budgetSignal < 0.2) {
      focus.push("Clarify budget range to improve deal predictability.");
    }
  }

  if (params.role === "hr") {
    if ((params.hr?.totalScore ?? 0) >= 75) {
      focus.push("Fast-track candidate to interview scheduling.");
    } else if ((params.hr?.totalScore ?? 0) >= 50) {
      focus.push("Collect one missing competency signal before final decision.");
    } else {
      focus.push("Politely close loop and preserve employer brand.");
    }
  }

  if (params.role === "support") {
    if (params.support?.priority === "high" || params.intentSignals.frustration >= 0.45) {
      focus.push("De-escalate emotionally and move to precise resolution steps.");
    } else {
      focus.push("Resolve fast and offer one preventive recommendation.");
    }
  }

  if (params.sentimentScore > 0.25) {
    focus.push("Leverage positive momentum for forward action.");
  }
  if (focus.length === 0) {
    focus.push("Drive toward measurable next action with minimal friction.");
  }
  return focus.slice(0, 4);
}

function inferManagerDirective(message: string) {
  const normalized = message.toLowerCase();
  const matched = MANAGER_INSTRUCTION_PATTERNS.some((pattern) => normalized.includes(pattern));
  if (!matched) {
    return null;
  }
  const clean = normalizeText(message);
  if (!clean) {
    return null;
  }
  return clean.slice(0, 400);
}

function normalizeQuestionSentence(sentence: string) {
  const cleaned = sentence.replace(/[?]+/g, "?").trim();
  if (!cleaned.endsWith("?")) {
    return `${cleaned.replace(/[.]+$/, "")}?`;
  }
  return cleaned;
}

function sentenceList(text: string) {
  return text
    .split(/\n+/)
    .flatMap((line) => line.split(/(?<=[.?!])\s+/))
    .map((item) => item.trim())
    .filter(Boolean);
}

function fallbackQuestion(params: {
  role: WorkforceRole;
  analysis: WorkforceAnalysis;
  userMessage: string;
}) {
  if (params.role === "sales") {
    if ((params.analysis.sales?.breakdown.authority ?? 0) < 65) {
      return "Are you the final decision-maker for this rollout?";
    }
    if ((params.analysis.sales?.breakdown.budgetClarity ?? 0) < 65) {
      return "What monthly budget range should I optimize this plan for?";
    }
    return "What timeline would make this rollout successful for your team?";
  }

  if (params.role === "hr") {
    if ((params.analysis.hr?.breakdown.skillMatch ?? 0) < 65) {
      return "Which must-have skills should we prioritize in the next screening pass?";
    }
    return "Would you like me to lock interview slots for the top candidate profile now?";
  }

  if (params.role === "support") {
    if (params.analysis.support?.category === "technical") {
      return "Can you share the exact error text so I can give a precise fix?";
    }
    if (params.analysis.support?.category === "billing") {
      return "Should I verify the charge timeline against your latest invoice now?";
    }
    return "Can you confirm the primary issue you want resolved first?";
  }

  return "What is the single most important outcome you want from this interaction?";
}

function ensureOneQuestionFlow(params: {
  text: string;
  role: WorkforceRole;
  analysis: WorkforceAnalysis;
  userMessage: string;
}) {
  const normalized = normalizeText(params.text).replace(/\s+\n/g, "\n");
  const sentences = sentenceList(normalized);
  const questions = sentences.filter((sentence) => sentence.includes("?"));

  if (questions.length === 0) {
    return `${normalized}\n\n${fallbackQuestion(params)}`;
  }

  const firstQuestion = normalizeQuestionSentence(questions[0]);
  const withoutExtraQuestions = normalized
    .replace(/[?]+/g, (match, offset) => {
      const before = normalized.slice(0, offset + 1);
      const priorQuestions = (before.match(/\?/g) ?? []).length;
      return priorQuestions <= 1 ? "?" : ".";
    })
    .replace(/\s+\./g, ".");

  if (withoutExtraQuestions.trim().endsWith("?")) {
    return withoutExtraQuestions.trim();
  }

  return `${withoutExtraQuestions.trim()}\n\n${firstQuestion}`;
}

function looksInternalOrRobotic(text: string) {
  const normalized = text.toLowerCase();
  if (INTERNAL_DISCLOSURE_PATTERNS.some((term) => normalized.includes(term))) {
    return true;
  }
  if (
    normalized.includes("as an ai") ||
    normalized.includes("based on the information provided") ||
    normalized.includes("to ensure we are aligned") ||
    normalized.includes("let me assist you with that inquiry")
  ) {
    return true;
  }
  if ((normalized.match(/\bi recommend\b/g) ?? []).length >= 2) {
    return true;
  }
  return false;
}

function stripBannedPhrases(text: string) {
  return text
    .replace(/as an ai[^.?!]*[.?!]?\s*/gi, "")
    .replace(/based on the information provided[^.?!]*[.?!]?\s*/gi, "")
    .replace(/to ensure we are aligned[^.?!]*[.?!]?\s*/gi, "")
    .replace(/let me assist you with that inquiry[^.?!]*[.?!]?\s*/gi, "")
    .replace(/\[(example|insert|placeholder)[^\]]*\]/gi, "")
    .trim();
}

function tokenSet(text: string) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .map((item) => item.trim())
      .filter((item) => item.length >= 3),
  );
}

function selectRelevantTrainingBlocks(params: {
  training: WorkforceTrainingBlock[];
  userMessage: string;
  maxBlocks: number;
}) {
  const queryEmbedding = toLiteEmbedding(params.userMessage);
  const scored = params.training.map((block) => {
    const content = normalizeText(block.content).slice(0, 2000);
    const embedding = toLiteEmbedding(`${block.knowledge_type} ${content}`);
    const similarity = cosineSimilarity(queryEmbedding, embedding);
    return {
      block: { ...block, content },
      similarity,
      embedding,
      embeddingKey: hashText(`${block.knowledge_type}|${content}`),
    };
  });

  return scored
    .sort((left, right) => right.similarity - left.similarity)
    .slice(0, Math.max(params.maxBlocks, 1));
}

function isNearDuplicate(textA: string, textB: string) {
  const a = tokenSet(textA);
  const b = tokenSet(textB);
  if (a.size === 0 || b.size === 0) {
    return false;
  }
  let intersection = 0;
  a.forEach((token) => {
    if (b.has(token)) {
      intersection += 1;
    }
  });
  const similarity = intersection / Math.max(Math.min(a.size, b.size), 1);
  return similarity >= 0.78;
}

function extractLastQuestion(text: string) {
  const questions = sentenceList(text).filter((item) => item.includes("?"));
  return questions.length > 0 ? questions[questions.length - 1].toLowerCase() : "";
}

function containsAnyTerm(text: string, terms: string[]) {
  const normalized = text.toLowerCase();
  return terms.some((term) => normalized.includes(term));
}

function chooseQuestionAvoidingRepeat(params: {
  primary: string;
  alternatives: string[];
  lastAiMessage?: string;
}) {
  const lastQuestion = extractLastQuestion(params.lastAiMessage ?? "");
  const options = [params.primary, ...params.alternatives].filter(Boolean);
  const unique = Array.from(new Set(options));
  const next = unique.find((candidate) => {
    const normalized = candidate.toLowerCase();
    return !lastQuestion || !normalized.includes(lastQuestion) && !lastQuestion.includes(normalized);
  });
  return next ?? unique[0] ?? params.primary;
}

function pickLocalizedCopy(params: {
  language: ConversationLanguage;
  english: string;
  hindi?: string;
  hinglish?: string;
  spanish?: string;
  portuguese?: string;
  french?: string;
  german?: string;
  arabic?: string;
}) {
  if (params.language === "hindi") {
    return params.hindi ?? params.english;
  }
  if (params.language === "hinglish") {
    return params.hinglish ?? params.english;
  }
  if (params.language === "spanish") {
    return params.spanish ?? params.english;
  }
  if (params.language === "portuguese") {
    return params.portuguese ?? params.english;
  }
  if (params.language === "french") {
    return params.french ?? params.english;
  }
  if (params.language === "german") {
    return params.german ?? params.english;
  }
  if (params.language === "arabic") {
    return params.arabic ?? params.english;
  }
  return params.english;
}

function buildSalesFallbackQuestion(params: {
  language: ConversationLanguage;
  userMessage: string;
  history?: WorkforceHistoryMessage[];
  analysis: WorkforceAnalysis;
  lastAiMessage?: string;
}) {
  const corpus = [params.userMessage, ...(params.history ?? []).map((item) => item.message)].join(" ").toLowerCase();
  const affirmative = /^(yes|yeah|yep|haan|han|ji|sure|correct|right|ok)\b/i.test(params.userMessage.trim());
  const priorAskedDecision = containsAnyTerm(params.lastAiMessage ?? "", ["decision-maker", "decision maker"]);
  const decisionKnown =
    containsAnyTerm(corpus, ["decision maker", "decision-maker", "founder", "owner", "final call"]) ||
    (priorAskedDecision && affirmative);
  const budgetKnown =
    parseDealValue(corpus, 0) > 0 || containsAnyTerm(corpus, ["budget", "price range", "inr", "usd", "rs"]);
  const timelineKnown = containsAnyTerm(corpus, ["today", "this week", "this month", "timeline", "deadline", "asap"]);

  if (!decisionKnown) {
    return chooseQuestionAvoidingRepeat({
      primary: pickLocalizedCopy({
        language: params.language,
        english: "Are you the final decision-maker for this rollout?",
        hindi: "क्या इस rollout का final decision आप लेते हैं?",
        hinglish: "Kya is rollout ka final decision aap lete ho?",
        spanish: "¿Usted toma la decisión final para este despliegue?",
        portuguese: "Você toma a decisão final deste rollout?",
        french: "Prenez-vous la décision finale pour ce déploiement ?",
        german: "Treffen Sie die finale Entscheidung für diesen Rollout?",
        arabic: "هل تتخذ القرار النهائي لهذا الإطلاق؟",
      }),
      alternatives: [
        pickLocalizedCopy({
          language: params.language,
          english: "Will you be approving this purchase decision?",
          hindi: "क्या approval भी आप ही देंगे?",
          hinglish: "Kya approval bhi aap hi handle karte ho?",
          spanish: "¿Usted aprobará esta compra?",
          portuguese: "Você fará a aprovação desta compra?",
          french: "Est-ce vous qui validerez cet achat ?",
          german: "Werden Sie diesen Kauf freigeben?",
          arabic: "هل ستعتمد هذا الشراء؟",
        }),
      ],
      lastAiMessage: params.lastAiMessage,
    });
  }
  if (!budgetKnown) {
    return chooseQuestionAvoidingRepeat({
      primary: pickLocalizedCopy({
        language: params.language,
        english: "What budget range should I optimize this plan for?",
        hindi: "मुझे किस budget range के हिसाब से plan optimize करना चाहिए?",
        hinglish: "Mujhe kis budget range ke hisaab se plan optimize karna chahiye?",
        spanish: "¿Qué rango de presupuesto debo considerar para este plan?",
      }),
      alternatives: [
        pickLocalizedCopy({
          language: params.language,
          english: "Share an approximate budget band so I can recommend the right setup.",
          hindi: "Approx budget बता दें, मैं सही setup suggest कर दूँगा।",
          hinglish: "Approx budget bata do, main sahi setup suggest kar dunga.",
          spanish: "Comparta un presupuesto aproximado y le recomiendo la mejor opción.",
        }),
      ],
      lastAiMessage: params.lastAiMessage,
    });
  }
  if (!timelineKnown) {
    return chooseQuestionAvoidingRepeat({
      primary: pickLocalizedCopy({
        language: params.language,
        english: "What rollout timeline are you targeting?",
        hindi: "आप किस timeline में rollout शुरू करना चाहते हैं?",
        hinglish: "Aap kis timeline mein rollout start karna chahte ho?",
        spanish: "¿Qué plazo tiene en mente para el despliegue?",
      }),
      alternatives: [
        pickLocalizedCopy({
          language: params.language,
          english: "By when do you want this live in your workflow?",
          hindi: "आप इसे workflow में कब तक live करना चाहते हैं?",
          hinglish: "Aap ise workflow mein kab tak live karna chahte ho?",
          spanish: "¿Para cuándo quiere tener esto en funcionamiento?",
        }),
      ],
      lastAiMessage: params.lastAiMessage,
    });
  }
  return chooseQuestionAvoidingRepeat({
    primary: pickLocalizedCopy({
      language: params.language,
      english: "Which time works for a 15-minute planning call today?",
      hindi: "आज 15-minute planning call के लिए कौन सा time best रहेगा?",
      hinglish: "Aaj 15-minute planning call ke liye kaunsa time best rahega?",
      spanish: "¿Qué horario le sirve hoy para una llamada de 15 minutos?",
    }),
    alternatives: [
      pickLocalizedCopy({
        language: params.language,
        english: "Would you like a quick execution plan based on this?",
        hindi: "क्या मैं इसके basis पर quick execution plan भेज दूँ?",
        hinglish: "Kya main iske basis par quick execution plan bhej du?",
        spanish: "¿Quiere que le envíe un plan de ejecución rápido?",
      }),
    ],
    lastAiMessage: params.lastAiMessage,
  });
}

function buildHrFallbackQuestion(params: {
  language: ConversationLanguage;
  userMessage: string;
  history?: WorkforceHistoryMessage[];
  lastAiMessage?: string;
}) {
  const corpus = [params.userMessage, ...(params.history ?? []).map((item) => item.message)].join(" ").toLowerCase();
  const experienceKnown = /\b(\d+)\s*(year|years|yr|yrs)\b/i.test(corpus);
  const skillKnown = containsAnyTerm(corpus, [
    "react",
    "node",
    "python",
    "testing",
    "automation",
    "sales",
    "support",
    "hr",
    "skill",
    "experience",
  ]);
  const locationKnown = containsAnyTerm(corpus, ["remote", "hybrid", "onsite", "location", "relocate"]);
  const availabilityKnown = containsAnyTerm(corpus, ["immediate", "notice", "joining", "days", "weeks", "month"]);

  if (!experienceKnown) {
    return chooseQuestionAvoidingRepeat({
      primary: pickLocalizedCopy({
        language: params.language,
        english: "How many years of relevant experience do you have for this role?",
        hindi: "इस role के लिए आपका relevant experience कितने years का है?",
        hinglish: "Is role ke liye aapka relevant experience kitne years ka hai?",
        spanish: "¿Cuántos años de experiencia relevante tiene para este puesto?",
      }),
      alternatives: [
        pickLocalizedCopy({
          language: params.language,
          english: "Can you share your latest role and tenure?",
          hindi: "क्या आप अपना latest role और tenure share कर सकते हैं?",
          hinglish: "Kya aap apna latest role aur tenure share kar sakte ho?",
          spanish: "¿Puede compartir su último puesto y duración?",
        }),
      ],
      lastAiMessage: params.lastAiMessage,
    });
  }
  if (!skillKnown) {
    return chooseQuestionAvoidingRepeat({
      primary: pickLocalizedCopy({
        language: params.language,
        english: "Which top 3 must-have skills are your strongest fit for this role?",
        hindi: "इस role के लिए आपकी top 3 strongest skills कौन सी हैं?",
        hinglish: "Is role ke liye aapki top 3 strongest skills kaun si hain?",
        spanish: "¿Cuáles son sus 3 habilidades más fuertes para este puesto?",
      }),
      alternatives: [
        pickLocalizedCopy({
          language: params.language,
          english: "Send a quick list of your strongest skills for this role.",
          hindi: "इस role के लिए अपनी strongest skills की quick list भेजें।",
          hinglish: "Is role ke liye apni strongest skills ki quick list bhejo.",
          spanish: "Envíe una lista breve de sus habilidades más fuertes para este puesto.",
        }),
      ],
      lastAiMessage: params.lastAiMessage,
    });
  }
  if (!locationKnown) {
    return chooseQuestionAvoidingRepeat({
      primary: pickLocalizedCopy({
        language: params.language,
        english: "Are you available for remote, hybrid, or onsite work?",
        hindi: "आप remote, hybrid, या onsite work के लिए available हैं?",
        hinglish: "Aap remote, hybrid, ya onsite work ke liye available ho?",
        spanish: "¿Está disponible para trabajo remoto, híbrido o presencial?",
      }),
      alternatives: [],
      lastAiMessage: params.lastAiMessage,
    });
  }
  if (!availabilityKnown) {
    return chooseQuestionAvoidingRepeat({
      primary: pickLocalizedCopy({
        language: params.language,
        english: "What is your notice period and earliest joining availability?",
        hindi: "आपका notice period क्या है, और earliest joining कब possible है?",
        hinglish: "Aapka notice period kya hai, aur earliest joining kab possible hai?",
        spanish: "¿Cuál es su preaviso y cuándo podría incorporarse?",
      }),
      alternatives: [],
      lastAiMessage: params.lastAiMessage,
    });
  }
  return chooseQuestionAvoidingRepeat({
    primary: pickLocalizedCopy({
      language: params.language,
      english: "Should I move your profile to the shortlist step?",
      hindi: "क्या मैं आपकी profile को shortlist step पर move कर दूँ?",
      hinglish: "Kya main aapki profile ko shortlist step par move kar du?",
      spanish: "¿Quiere que mueva su perfil al paso de preselección?",
    }),
    alternatives: [],
    lastAiMessage: params.lastAiMessage,
  });
}

function buildSupportFallbackQuestion(params: {
  language: ConversationLanguage;
  analysis: WorkforceAnalysis;
  userMessage: string;
  history?: WorkforceHistoryMessage[];
  lastAiMessage?: string;
}) {
  const corpus = [params.userMessage, ...(params.history ?? []).map((item) => item.message)].join(" ").toLowerCase();
  const hasOrderOrInvoice = containsAnyTerm(corpus, ["order", "invoice", "transaction", "payment id", "ticket"]);
  const hasErrorText = containsAnyTerm(corpus, ["error", "failed", "code", "not working", "unable"]);

  if (params.analysis.support?.category === "technical" && !hasErrorText) {
    return chooseQuestionAvoidingRepeat({
      primary: pickLocalizedCopy({
        language: params.language,
        english: "Can you share the exact error text so I can fix this precisely?",
        hindi: "कृपया exact error text share करें, ताकि मैं precise fix दे सकूँ।",
        hinglish: "Please exact error text share karo, taaki main precise fix de sakun.",
        spanish: "¿Puede compartir el texto exacto del error para resolverlo con precisión?",
      }),
      alternatives: [],
      lastAiMessage: params.lastAiMessage,
    });
  }
  if (
    (params.analysis.support?.category === "billing" || params.analysis.support?.category === "refund") &&
    !hasOrderOrInvoice
  ) {
    return chooseQuestionAvoidingRepeat({
      primary: pickLocalizedCopy({
        language: params.language,
        english: "Please share the order or invoice reference so I can verify billing quickly.",
        hindi: "कृपया order या invoice reference share करें, ताकि मैं billing जल्दी verify कर सकूँ।",
        hinglish: "Please order ya invoice reference share karo, taaki main billing jaldi verify kar sakun.",
        spanish: "Comparta la referencia del pedido o factura para validar la facturación rápidamente.",
      }),
      alternatives: [],
      lastAiMessage: params.lastAiMessage,
    });
  }
  return chooseQuestionAvoidingRepeat({
    primary: pickLocalizedCopy({
      language: params.language,
      english: "Should I resolve the root issue first, or give an immediate workaround first?",
      hindi: "मैं पहले root issue resolve करूँ या immediate workaround दूँ?",
      hinglish: "Main pehle root issue resolve karu ya immediate workaround du?",
      spanish: "¿Prefiere que resuelva la causa raíz o le dé primero una solución inmediata?",
    }),
    alternatives: [],
    lastAiMessage: params.lastAiMessage,
  });
}

function localizedQuestion(params: {
  role: WorkforceRole;
  language: ConversationLanguage;
  analysis: WorkforceAnalysis;
  userMessage: string;
  history?: WorkforceHistoryMessage[];
  lastAiMessage?: string;
}) {
  if (params.role === "sales") {
    return buildSalesFallbackQuestion({
      language: params.language,
      userMessage: params.userMessage,
      history: params.history,
      analysis: params.analysis,
      lastAiMessage: params.lastAiMessage,
    });
  }
  if (params.role === "hr") {
    return buildHrFallbackQuestion({
      language: params.language,
      userMessage: params.userMessage,
      history: params.history,
      lastAiMessage: params.lastAiMessage,
    });
  }
  if (params.role === "support") {
    return buildSupportFallbackQuestion({
      language: params.language,
      analysis: params.analysis,
      userMessage: params.userMessage,
      history: params.history,
      lastAiMessage: params.lastAiMessage,
    });
  }
  return pickLocalizedCopy({
    language: params.language,
    english: fallbackQuestion({
      role: params.role,
      analysis: params.analysis,
      userMessage: params.userMessage,
    }),
    hindi: "अभी आपका primary goal क्या है?",
    hinglish: "Abhi aapka primary goal kya hai?",
    spanish: "¿Cuál es su objetivo principal en este momento?",
    portuguese: "Qual é seu principal objetivo agora?",
    french: "Quel est votre objectif principal maintenant ?",
    german: "Was ist Ihr wichtigstes Ziel im Moment?",
    arabic: "ما هو هدفك الرئيسي الآن؟",
  });
}

function buildHumanFallbackResponse(params: {
  role: WorkforceRole;
  language: ConversationLanguage;
  analysis: WorkforceAnalysis;
  userMessage: string;
  history?: WorkforceHistoryMessage[];
  lastAiMessage?: string;
}) {
  const question = localizedQuestion(params);
  if (params.role === "hr") {
    return `${pickLocalizedCopy({
      language: params.language,
      english: "Got it. I will keep this hiring conversation structured and fast.",
      hindi: "ठीक है। मैं इस hiring conversation को structured और fast रखूँगा।",
      hinglish: "Theek hai. Main is hiring conversation ko structured aur fast rakhunga.",
      spanish: "Entendido. Mantendré esta conversación de contratación estructurada y rápida.",
    })}\n\n${question}`;
  }
  if (params.role === "sales") {
    return `${pickLocalizedCopy({
      language: params.language,
      english: "Sure. I will keep this practical and focused on the next business step.",
      hindi: "ज़रूर। मैं इसे practical रखूँगा और next business step पर focus करूँगा।",
      hinglish: "Sure. Main ise practical rakhunga aur next business step par focus karunga.",
      spanish: "Claro. Mantendré esto práctico y enfocado en el siguiente paso comercial.",
    })}\n\n${question}`;
  }
  if (params.role === "support") {
    return `${pickLocalizedCopy({
      language: params.language,
      english: "I can help fix this. Let me take the fastest clear path.",
      hindi: "मैं इसे ठीक कराने में मदद कर सकता हूँ। चलिए fastest clear path लेते हैं।",
      hinglish: "Main ise fix karne mein help kar sakta hoon. Chaliye fastest clear path lete hain.",
      spanish: "Puedo ayudar a resolver esto. Tomemos la ruta más rápida y clara.",
    })}\n\n${question}`;
  }
  return `${pickLocalizedCopy({
    language: params.language,
    english: "Understood. I will move this toward the right next step.",
    hindi: "समझ गया। मैं इसे सही next step की तरफ ले जाऊँगा।",
    hinglish: "Samajh gaya. Main ise sahi next step ki taraf le jaunga.",
    spanish: "Entendido. Llevaré esto al siguiente paso correcto.",
  })}\n\n${question}`;
}

function messageContainsAny(message: string, terms: string[]) {
  const normalized = message.toLowerCase();
  return terms.some((term) => normalized.includes(term));
}

function computeSentimentScore(message: string) {
  const normalized = message.toLowerCase();
  let score = 0;

  NEGATIVE_WORDS.forEach((term) => {
    if (normalized.includes(term)) {
      score -= 0.2;
    }
  });

  POSITIVE_WORDS.forEach((term) => {
    if (normalized.includes(term)) {
      score += 0.15;
    }
  });

  return clamp(score, -1, 1);
}

function detectIndustryTone(industry?: string | null, training?: WorkforceTrainingBlock[]) {
  const normalizedIndustry = (industry ?? "").toLowerCase();
  for (const [key, tone] of Object.entries(INDUSTRY_TONE_MAP)) {
    if (normalizedIndustry.includes(key)) {
      return tone;
    }
  }

  const trainingText = (training ?? []).map((item) => item.content.toLowerCase()).join(" ");
  for (const [key, tone] of Object.entries(INDUSTRY_TONE_MAP)) {
    if (trainingText.includes(key)) {
      return tone;
    }
  }

  return "Professional, strategic, efficient, and outcome-oriented tone.";
}

function inferPolicyIntent(message: string) {
  return messageContainsAny(message, [
    "policy",
    "terms",
    "condition",
    "clause",
    "compliance",
    "legal",
    "guideline",
    "rule",
    "refund policy",
  ]);
}

function inferRisk(message: string, sentimentScore: number) {
  const reasons: string[] = [];
  if (messageContainsAny(message, HIGH_RISK_WORDS)) {
    reasons.push("High-risk legal/compliance vocabulary detected.");
  }
  if (messageContainsAny(message, ["refund", "chargeback", "cancel now"])) {
    reasons.push("Refund or cancellation pressure detected.");
  }
  if (sentimentScore <= -0.45) {
    reasons.push("Strong negative sentiment detected.");
  }

  if (reasons.length >= 2) {
    return { level: "high" as RiskLevel, reasons, escalate: true };
  }
  if (reasons.length === 1) {
    return { level: "medium" as RiskLevel, reasons, escalate: true };
  }
  return { level: "low" as RiskLevel, reasons, escalate: false };
}

function parseDealValue(message: string, fallback = 50000) {
  const moneyMatches = Array.from(
    message.matchAll(/(?:\u20B9|rs|inr|\$|usd|rupee|dollar)\s*([0-9]+(?:,[0-9]{2,3})*(?:\.[0-9]+)?)/gi),
  );
  if (moneyMatches.length > 0) {
    const numeric = moneyMatches
      .map((match) => Number.parseFloat((match[1] ?? "0").replace(/,/g, "")))
      .filter((value) => Number.isFinite(value) && value > 0);
    if (numeric.length > 0) {
      return Math.max(...numeric);
    }
  }

  const plainNumberMatch = message.match(/\b([1-9][0-9]{3,})\b/);
  if (plainNumberMatch?.[1]) {
    const plain = Number.parseInt(plainNumberMatch[1], 10);
    if (Number.isFinite(plain) && plain > 0) {
      return plain;
    }
  }

  return fallback;
}

function scoreSales(message: string, history: WorkforceHistoryMessage[], training: WorkforceTrainingBlock[]) {
  const normalized = message.toLowerCase();
  const budgetClarity =
    messageContainsAny(normalized, ["budget", "price", "cost", "rs", "inr", "$", "usd", "month", "year"]) ? 90 : 45;
  const urgency =
    messageContainsAny(normalized, ["today", "asap", "urgent", "immediately", "this week", "now"]) ? 88 : 52;
  const authority =
    messageContainsAny(normalized, ["i decide", "decision maker", "founder", "owner", "head", "final call"]) ? 84 : 48;
  const engagementDepth = clamp(35 + Math.min(message.length / 3, 55) + Math.min(history.length * 3, 10), 30, 98);

  const knownIndustries = training
    .filter((block) => /industry|segment|icp|audience/i.test(block.knowledge_type))
    .map((block) => block.content.toLowerCase())
    .join(" ");
  const industryFit = knownIndustries && normalized && knownIndustries.includes(normalized) ? 82 : 60;

  const weighted =
    budgetClarity * 0.25 +
    urgency * 0.25 +
    authority * 0.2 +
    engagementDepth * 0.15 +
    industryFit * 0.15;
  const totalScore = Math.round(clamp(weighted, 0, 100));

  const status: SalesAnalysis["status"] =
    totalScore >= 70 ? "hot" : totalScore >= 40 ? "warm" : "cold";

  const objectionTypes = [
    messageContainsAny(normalized, ["expensive", "too costly", "high price"]) ? "too_expensive" : null,
    messageContainsAny(normalized, ["need time", "later", "not now"]) ? "need_time" : null,
    messageContainsAny(normalized, ["competitor", "other option", "comparison"]) ? "competitor_comparison" : null,
    messageContainsAny(normalized, ["trust", "proof", "case study", "guarantee"]) ? "trust_concern" : null,
  ].filter((item): item is string => Boolean(item));

  const closeProbability = clamp(
    (totalScore / 100) * (status === "hot" ? 0.75 : status === "warm" ? 0.45 : 0.18),
    0.05,
    0.92,
  );
  const detectedDealValue = parseDealValue(message);
  const expectedRevenue = Math.round(detectedDealValue * closeProbability);

  return {
    totalScore,
    status,
    closeProbability,
    detectedDealValue,
    expectedRevenue,
    objectionTypes,
    breakdown: {
      budgetClarity,
      urgency,
      authority,
      engagementDepth,
      industryFit,
    },
  };
}

function scoreHr(message: string, training: WorkforceTrainingBlock[]) {
  const normalized = message.toLowerCase();
  const yearsMatch = normalized.match(/(\d+)\s*\+?\s*(?:year|years|yr|yrs)/);
  const years = yearsMatch?.[1] ? Number.parseInt(yearsMatch[1], 10) : 0;

  const experienceRelevance = years >= 6 ? 90 : years >= 4 ? 80 : years >= 2 ? 65 : years > 0 ? 52 : 35;

  const requiredSkills = training
    .filter((block) => /skill|screen|criteria|requirement/i.test(block.knowledge_type))
    .flatMap((block) =>
      block.content
        .toLowerCase()
        .split(/[,\n|]/)
        .map((item) => item.trim())
        .filter((item) => item.length >= 3),
    )
    .slice(0, 30);
  const skillHits = requiredSkills.filter((skill) => normalized.includes(skill)).length;
  const skillMatch =
    requiredSkills.length === 0 ? 60 : clamp(Math.round((skillHits / requiredSkills.length) * 100), 20, 96);

  const locationFit =
    messageContainsAny(normalized, ["remote", "hybrid", "onsite", "on-site", "location", "relocate"]) ? 78 : 52;
  const salaryAlignment =
    messageContainsAny(normalized, ["salary", "ctc", "compensation", "notice", "expectation"]) ? 76 : 56;
  const availability =
    messageContainsAny(normalized, ["immediate", "join now"]) ? 92 :
    messageContainsAny(normalized, ["15 days", "2 weeks"]) ? 82 :
    messageContainsAny(normalized, ["30 days", "1 month"]) ? 66 : 54;

  const weighted =
    experienceRelevance * 0.3 +
    skillMatch * 0.25 +
    locationFit * 0.1 +
    salaryAlignment * 0.2 +
    availability * 0.15;
  const totalScore = Math.round(clamp(weighted, 0, 100));
  const status: HrAnalysis["status"] =
    totalScore >= 75 ? "shortlisted" : totalScore >= 50 ? "review" : "rejected";

  const now = Date.now();
  const calendarSlotSuggestions = [1, 2, 3].map((dayOffset) => {
    const start = new Date(now + dayOffset * 24 * 60 * 60 * 1000);
    start.setHours(11 + dayOffset, 0, 0, 0);
    return start.toISOString();
  });

  const candidateProfile = {
    score: totalScore,
    status,
    yearsExperience: years,
    salaryMentioned: messageContainsAny(normalized, ["salary", "ctc", "compensation"]),
    availability,
    locationSignals: locationFit,
    skillMatch,
  };

  return {
    totalScore,
    status,
    breakdown: {
      experienceRelevance,
      skillMatch,
      locationFit,
      salaryAlignment,
      availability,
    },
    calendarSlotSuggestions,
    onboardingChecklist: HR_ONBOARDING_CHECKLIST,
    candidateProfile,
  };
}

function classifySupport(message: string) {
  const normalized = message.toLowerCase();
  const sentimentScore = computeSentimentScore(message);

  let category: SupportCategory = "general";
  if (messageContainsAny(normalized, ["refund", "money back", "cancel"])) {
    category = "refund";
  } else if (messageContainsAny(normalized, ["invoice", "billing", "payment", "charge"])) {
    category = "billing";
  } else if (messageContainsAny(normalized, ["delivery", "shipment", "tracking", "order late"])) {
    category = "delivery";
  } else if (messageContainsAny(normalized, ["error", "bug", "not working", "failed", "login issue", "technical"])) {
    category = "technical";
  }

  let priority: SupportPriority = "medium";
  if (category === "refund" || sentimentScore <= -0.45 || messageContainsAny(normalized, ["urgent", "angry", "escalate"])) {
    priority = "high";
  } else if (category === "general" && sentimentScore > -0.2) {
    priority = "low";
  }

  const satisfactionRisk: RiskLevel =
    priority === "high" ? "high" : sentimentScore <= -0.2 ? "medium" : "low";

  return {
    category,
    priority,
    sentimentScore,
    satisfactionRisk,
    issueSummary: message.slice(0, 240),
  };
}

function inferComplexity(params: {
  message: string;
  role: WorkforceRole;
  policyIntent: boolean;
  riskLevel: RiskLevel;
  sales: SalesAnalysis | null;
  support: SupportAnalysis | null;
  intentSignals: IntentSignals;
}) {
  const messageLength = params.message.length;
  const questionCount = (params.message.match(/\?/g) ?? []).length;
  const highReasoning =
    params.policyIntent ||
    params.riskLevel === "high" ||
    messageLength > 340 ||
    questionCount >= 3 ||
    params.intentSignals.authority >= 0.5;
  if (highReasoning) {
    return "high" as ComplexityLevel;
  }

  if (params.role === "support" && params.support?.priority === "high") {
    return "medium" as ComplexityLevel;
  }
  if (params.role === "sales" && params.sales && (params.sales.status === "hot" || params.sales.objectionTypes.length > 0)) {
    return "medium" as ComplexityLevel;
  }

  if (messageLength < 90 && questionCount <= 1) {
    return "low" as ComplexityLevel;
  }

  return "medium" as ComplexityLevel;
}

function chooseMode(params: {
  role: WorkforceRole;
  complexity: ComplexityLevel;
  sales: SalesAnalysis | null;
  support: SupportAnalysis | null;
  intentSignals: IntentSignals;
}) {
  if (params.complexity === "high") {
    return "accuracy_optimized" as AiOptimizationMode;
  }
  if (params.role === "support" && (params.support?.priority === "high" || params.intentSignals.frustration >= 0.5)) {
    return "speed_optimized" as AiOptimizationMode;
  }
  if (
    params.role === "sales" &&
    params.sales &&
    (params.sales.status === "hot" || params.sales.objectionTypes.length > 0 || params.intentSignals.buyingIntent >= 0.45)
  ) {
    return "speed_optimized" as AiOptimizationMode;
  }
  if (params.role === "hr" && params.complexity !== "low") {
    return "speed_optimized" as AiOptimizationMode;
  }
  if (params.complexity === "low") {
    return "cost_optimized" as AiOptimizationMode;
  }
  return "speed_optimized" as AiOptimizationMode;
}

function getObjectiveProfile(role: WorkforceRole): ObjectiveProfile {
  if (role === "sales") {
    return {
      role,
      objectiveTitle: "Revenue Acceleration Manager",
      primaryObjective: "Maximize qualified conversion and close velocity.",
      secondaryObjective: "Increase expected pipeline revenue with disciplined follow-up.",
      kpis: [
        "Lead score quality distribution (hot/warm/cold)",
        "Expected revenue and close probability",
        "Follow-up completion velocity",
        "Objection-to-conversion recovery rate",
      ],
      workflow: [
        "Qualify lead with budget, urgency, authority, intent, industry fit",
        "Score and prioritize hot leads for human closer notification",
        "Handle objections with acknowledge -> reframe -> proof -> re-close",
        "Maintain follow-up sequence until response or closure",
      ],
    };
  }

  if (role === "hr") {
    return {
      role,
      objectiveTitle: "Digital HR Operations Manager",
      primaryObjective: "Optimize hiring speed and candidate filter quality.",
      secondaryObjective: "Reduce administrative load through structured automation.",
      kpis: [
        "Time-to-shortlist",
        "Candidate quality score",
        "Interview booking time",
        "Onboarding completion rate",
      ],
      workflow: [
        "Run structured screening with weighted scoring",
        "Classify candidate: shortlisted, review, or rejected",
        "Propose interview slots and maintain scheduling flow",
        "Collect onboarding documents with checklist validation",
      ],
    };
  }

  if (role === "support") {
    return {
      role,
      objectiveTitle: "Customer Retention Guardian",
      primaryObjective: "Resolve customer issues with speed and precision.",
      secondaryObjective: "Protect trust and reduce churn risk through intelligent escalation.",
      kpis: [
        "Resolution speed",
        "Escalation quality",
        "Customer sentiment recovery",
        "Satisfaction confirmation rate",
      ],
      workflow: [
        "Classify issue and assign priority",
        "Create ticket summary and route action plan",
        "Resolve or escalate based on risk signals",
        "Confirm resolution and collect satisfaction feedback",
      ],
    };
  }

  return {
    role: "custom",
    objectiveTitle: "Digital Operations Specialist",
    primaryObjective: "Execute defined workflows with measurable business outcomes.",
    secondaryObjective: "Minimize manual effort and maximize clarity of next actions.",
    kpis: [
      "Action completion speed",
      "Outcome consistency",
      "Escalation correctness",
    ],
    workflow: [
      "Clarify objective and constraints",
      "Execute structured decision flow",
      "Deliver concise action recommendation with next step",
    ],
  };
}

function buildFollowUpPlan(role: WorkforceRole, sales: SalesAnalysis | null) {
  if (role !== "sales" || !sales || sales.status === "cold") {
    return [] as FollowUpStep[];
  }

  return [
    { afterHours: 1, goal: "Reminder", messageFrame: "Short reminder with immediate next step." },
    { afterHours: 24, goal: "Value reinforcement", messageFrame: "Outcome-focused proof point and relevance summary." },
    { afterHours: 48, goal: "Scarcity or case study", messageFrame: "Social proof or deadline framing with clear CTA." },
    { afterHours: 72, goal: "Final CTA", messageFrame: "Polite close-loop message with one-click next action." },
  ];
}

function mapSupportCategory(category: SupportCategory): SupportTicketDraft["category"] {
  if (category === "billing" || category === "refund") {
    return "billing";
  }
  if (category === "technical" || category === "delivery") {
    return "technical";
  }
  return "general";
}

function makeSupportTicketDraft(support: SupportAnalysis | null, riskLevel: RiskLevel): SupportTicketDraft | null {
  if (!support) {
    return null;
  }
  const shouldCreate = support.category !== "general" || support.priority === "high" || riskLevel !== "low";
  return {
    shouldCreate,
    category: mapSupportCategory(support.category),
    subject: `${support.category.toUpperCase()} issue - ${support.priority.toUpperCase()} priority`,
    message: `Issue summary: ${support.issueSummary}\nCategory: ${support.category}\nPriority: ${support.priority}\nSentiment score: ${support.sentimentScore.toFixed(2)}`,
    priority: support.priority,
    sentimentScore: support.sentimentScore,
  };
}

function inferCollaboration(role: WorkforceRole, message: string, sales: SalesAnalysis | null, _support: SupportAnalysis | null) {
  const normalized = message.toLowerCase();
  if (role === "sales" && (messageContainsAny(normalized, ["paid", "payment done", "purchased", "subscription active"]) || sales?.status === "hot")) {
    return {
      fromRole: "sales" as WorkforceRole,
      toRole: "support" as WorkforceRole,
      reason: "Purchase intent detected. Hand off to support for onboarding and retention continuity.",
      priority: "high" as const,
    };
  }

  if (role === "support" && messageContainsAny(normalized, ["upgrade", "premium", "additional feature", "enterprise plan"])) {
    return {
      fromRole: "support" as WorkforceRole,
      toRole: "sales" as WorkforceRole,
      reason: "Upsell opportunity detected in support conversation.",
      priority: "normal" as const,
    };
  }

  if (role === "hr" && messageContainsAny(normalized, ["shortlisted", "offer accepted", "joined"])) {
    return {
      fromRole: "hr" as WorkforceRole,
      toRole: "operations" as const,
      reason: "Candidate progression detected. Sync onboarding details with internal operations.",
      priority: "normal" as const,
    };
  }

  return null;
}

function formatCompressedRecentTurns(messages: WorkforceHistoryMessage[]) {
  if (messages.length === 0) {
    return "- none";
  }
  return messages
    .slice(-5)
    .map((item) => `- ${item.sender === "user" ? "Customer" : "Employee"}: ${normalizeText(item.message).slice(0, 200)}`)
    .join("\n");
}

function readCustomerMemory(existing: Record<string, unknown>, memoryScopeKey: string, customerIdentifier: string) {
  const memoryRoot = safeObject(existing.workforce_memory);
  const customers = safeObject(memoryRoot.customers);
  const scoped = safeObject(customers[memoryScopeKey]);
  if (Object.keys(scoped).length > 0) {
    return scoped;
  }
  return safeObject(customers[customerIdentifier]);
}

function titleCaseRole(role: WorkforceRole) {
  if (role === "hr") {
    return "HR Employee";
  }
  if (role === "support") {
    return "Support Employee";
  }
  if (role === "sales") {
    return "Sales Employee";
  }
  return "Custom Employee";
}

function inferWorkspaceServices(training: WorkforceTrainingBlock[]) {
  const extracted = training
    .filter((item) => /faq|service|product|pricing|policy|knowledge|doc/i.test(item.knowledge_type))
    .flatMap((item) =>
      item.content
        .split(/[\n,.|]/)
        .map((part) => normalizeText(part))
        .filter((part) => part.length >= 6 && part.length <= 80),
    );

  return Array.from(new Set(extracted)).slice(0, 6);
}

function toStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as string[];
  }
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function normalizeIntentLabel(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

function safeEntriesArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as Record<string, unknown>[];
  }
  return value.filter((item) => item && typeof item === "object" && !Array.isArray(item)) as Record<string, unknown>[];
}

function readWorkspaceLearning(params: {
  behaviorRules: Record<string, unknown>;
  companyId?: string;
  role: WorkforceRole;
  nicheKey: NicheKey;
  primaryIntent: PrimaryIntent;
}) {
  const learningRoot = safeObject(params.behaviorRules.workforce_learning);
  const workspaces = safeObject(learningRoot.workspaces);
  const workspaceKey = params.companyId || "global";
  const workspaceLearning = safeObject(workspaces[workspaceKey]);
  const byRole = safeObject(workspaceLearning.by_role);
  const roleLearning = safeObject(byRole[params.role]);
  const byIntent = safeObject(roleLearning.by_intent);
  const intentKey = normalizeIntentLabel(params.primaryIntent);
  const intentLearning = safeObject(byIntent[intentKey]);
  const byNiche = safeObject(roleLearning.by_niche);
  const nicheLearning = safeObject(byNiche[params.nicheKey]);
  const bestResponses = safeEntriesArray(roleLearning.best_responses)
    .filter((item) => !item.intent || normalizeIntentLabel(String(item.intent)) === intentKey)
    .slice(-4);
  const managerCorrections = safeEntriesArray(roleLearning.manager_corrections).slice(-4);
  const highPatterns = toStringArray(intentLearning.high_conversion_patterns).slice(-5);
  const lowPatterns = toStringArray(intentLearning.low_performance_patterns).slice(-5);
  const scoreRaw =
    Number(roleLearning.employee_score ?? workspaceLearning.employee_score ?? learningRoot.employee_score ?? 76);

  return {
    workspaceKey,
    highPatterns,
    lowPatterns,
    bestResponses,
    managerCorrections,
    recentOutcomes: toStringArray(roleLearning.recent_outcomes).slice(-6),
    decisionBias: typeof roleLearning.decision_bias === "string" ? roleLearning.decision_bias : "",
    nichePatterns: toStringArray(nicheLearning.high_conversion_patterns).slice(-4),
    employeeScore: clamp(Number.isFinite(scoreRaw) ? scoreRaw : 76, 45, 99),
  };
}

function inferOutcomeType(params: {
  role: WorkforceRole;
  nextAction: WorkforceAction;
  aiResponse: string;
  userMessage: string;
  analysis: WorkforceAnalysis;
}) {
  const combined = normalizeText(`${params.userMessage} ${params.aiResponse}`);
  if (messageContainsAny(combined, ["meeting booked", "call booked", "site visit", "demo booked", "schedule confirmed"])) {
    return "meeting_booked";
  }
  if (messageContainsAny(combined, ["order resolved", "issue fixed", "resolved", "done for you", "refund initiated"])) {
    return "issue_resolved";
  }
  if (messageContainsAny(combined, ["phone", "email", "contact me", "send details", "share your number"])) {
    return "lead_captured";
  }
  if (params.analysis.riskLevel === "high" || params.nextAction === "escalate_to_human") {
    return "customer_lost";
  }
  return "no_response";
}

function inferConversationStage(params: {
  history: WorkforceHistoryMessage[];
  primaryIntent: PrimaryIntent;
  sales: SalesAnalysis | null;
  support: SupportAnalysis | null;
  customerMemory: Record<string, unknown>;
  nicheFlow: string[];
}) {
  const storedStage = typeof params.customerMemory.conversation_stage === "string"
    ? params.customerMemory.conversation_stage.toLowerCase()
    : "";
  if (storedStage === "greeting" || storedStage === "qualification" || storedStage === "solution" || storedStage === "decision" || storedStage === "follow_up") {
    return storedStage as ConversationStage;
  }

  if (params.history.length <= 1) {
    return "greeting";
  }
  if (params.nicheFlow.length > 0 && params.history.length <= 2) {
    return "qualification";
  }
  if (params.primaryIntent === "customer_support_issue" || params.primaryIntent === "complaint") {
    return params.support?.priority === "high" ? "solution" : "qualification";
  }
  if (params.sales?.status === "hot") {
    return "decision";
  }
  if (params.primaryIntent === "pricing_request" || params.primaryIntent === "sales_inquiry") {
    return "qualification";
  }
  return "solution";
}

function inferNextAction(params: {
  role: WorkforceRole;
  stage: ConversationStage;
  primaryIntent: PrimaryIntent;
  sales: SalesAnalysis | null;
  support: SupportAnalysis | null;
  hr: HrAnalysis | null;
  customerMemory: Record<string, unknown>;
  managerRuntimeBrief: string;
  hasKnowledge: boolean;
  nicheAllowedActions: string[];
  learningDecisionBias: string;
}) {
  const mandatoryFields = Array.isArray(params.customerMemory.mandatory_fields)
    ? (params.customerMemory.mandatory_fields as unknown[]).map((item) => String(item).toLowerCase())
    : [];
  const allowed = new Set(params.nicheAllowedActions);
  const budgetKnown = typeof params.customerMemory.budget === "string" && params.customerMemory.budget.trim();
  const locationKnown = typeof params.customerMemory.preferred_location === "string" && params.customerMemory.preferred_location.trim();
  const shouldDelayBudget = /budget_after_context/i.test(params.learningDecisionBias);

  if (params.role === "sales") {
    if (allowed.has("ask_location") && !locationKnown) {
      return "ask_location";
    }
    if (mandatoryFields.includes("budget") && !budgetKnown) {
      return "ask_budget";
    }
    if (!shouldDelayBudget && allowed.has("ask_budget") && !budgetKnown && params.stage !== "greeting") {
      return "ask_budget";
    }
    if (allowed.has("suggest_property") && locationKnown && budgetKnown) {
      return "suggest_property";
    }
    if (allowed.has("schedule_visit") && params.stage === "decision" && params.sales?.status !== "cold") {
      return "schedule_visit";
    }
    if (params.stage === "decision" && params.sales?.status === "hot") {
      return params.managerRuntimeBrief.toLowerCase().includes("meeting booking workflow: enabled")
        ? "schedule_meeting"
        : "share_pricing";
    }
    if (params.primaryIntent === "pricing_request" && params.hasKnowledge) {
      return "share_pricing";
    }
    return "ask_business_type";
  }

  if (params.role === "support") {
    if (allowed.has("track_shipment") && params.support?.category === "delivery") {
      return "track_shipment";
    }
    if (allowed.has("handle_refund") && params.support?.category === "refund") {
      return "handle_refund";
    }
    if (params.support?.category === "billing") {
      return "request_order_id";
    }
    if (params.support?.priority === "high") {
      return "escalate_to_human";
    }
    return params.stage === "solution" ? "suggest_solution" : "diagnose_issue";
  }

  if (params.role === "hr") {
    if (allowed.has("ask_location") && typeof params.customerMemory.location !== "string") {
      return "ask_location";
    }
    if (params.hr?.status === "shortlisted") {
      return "shortlist_candidate";
    }
    if (params.hr?.status === "rejected") {
      return "reject_candidate";
    }
    return "ask_experience";
  }

  if (params.stage === "follow_up") {
    return "follow_up";
  }
  return "clarify_need";
}

function inferCustomerGoal(message: string, primaryIntent: PrimaryIntent) {
  const cleaned = normalizeText(message).slice(0, 140);
  if (cleaned) {
    return cleaned;
  }
  return primaryIntent.replace(/_/g, " ");
}

function inferDecisionStatus(stage: ConversationStage, shouldEscalate: boolean) {
  if (shouldEscalate) {
    return "escalation_required";
  }
  if (stage === "decision") {
    return "decision_pending";
  }
  if (stage === "solution") {
    return "solution_in_progress";
  }
  return "open";
}

function sanitizeRoleSystemPrompt(prompt: string | null | undefined) {
  if (!prompt) {
    return "";
  }
  if (/well\s*streak ai/i.test(prompt)) {
    return "";
  }
  return normalizeText(prompt);
}

export function createWorkforceExecutionPlan(input: ExecutionInput): WorkforceExecutionPlan {
  const objective = getObjectiveProfile(input.role);
  const sentimentScore = computeSentimentScore(input.userMessage);
  const conversationLanguage = detectConversationLanguage({
    message: input.userMessage,
    history: input.history,
  });
  const intentSignals = inferIntentSignals(input.userMessage, sentimentScore);
  const primaryIntent = detectPrimaryIntent({
    message: input.userMessage,
    role: input.role,
    sentimentScore,
  });
  const risk = inferRisk(input.userMessage, sentimentScore);
  const policyIntent = inferPolicyIntent(input.userMessage);
  const sales = input.role === "sales" ? scoreSales(input.userMessage, input.history, input.training) : null;
  const hr = input.role === "hr" ? scoreHr(input.userMessage, input.training) : null;
  const support = input.role === "support" ? classifySupport(input.userMessage) : null;
  const complexity = inferComplexity({
    message: input.userMessage,
    role: input.role,
    policyIntent,
    riskLevel: risk.level,
    sales,
    support,
    intentSignals,
  });
  const modeOverride = chooseMode({
    role: input.role,
    complexity,
    sales,
    support,
    intentSignals,
  });

  const industryTone = detectIndustryTone(input.industry, input.training);
  const nicheProfile = resolveNicheProfile(input.industry);
  const nicheKey = resolveNicheKey(input.industry);
  const followUpPlan = buildFollowUpPlan(input.role, sales);
  const supportTicket = makeSupportTicketDraft(support, risk.level);
  const collaboration = inferCollaboration(input.role, input.userMessage, sales, support);

  const extractedLeadProfile =
    sales
      ? {
          score: sales.totalScore,
          status: sales.status,
          expectedRevenue: sales.expectedRevenue,
          closeProbability: sales.closeProbability,
          objections: sales.objectionTypes,
          budgetSignal: sales.breakdown.budgetClarity,
          urgencySignal: sales.breakdown.urgency,
          authoritySignal: sales.breakdown.authority,
          buyingIntentSignal: intentSignals.buyingIntent,
        }
      : null;

  const extractedCandidateProfile = hr ? hr.candidateProfile : null;
  const strategicFocus = inferStrategicFocus({
    role: input.role,
    intentSignals,
    sentimentScore,
    sales,
    hr,
    support,
  });
  const brainScopeKey = buildScopedMemoryKey({
    companyId: input.companyId,
    companyName: input.companyName,
    role: input.role,
    customerIdentifier: input.customerIdentifier,
  });

  const productivityImpact = {
    timeSavedMinutes:
      input.role === "support" ? 18 :
      input.role === "sales" ? 22 :
      input.role === "hr" ? 26 : 14,
    workloadReducedPercent:
      input.role === "support" ? 34 :
      input.role === "sales" ? 29 :
      input.role === "hr" ? 37 : 22,
    revenueInfluenced: sales?.expectedRevenue ?? 0,
    estimatedCostSaved:
      input.role === "support" ? 600 :
      input.role === "sales" ? 900 :
      input.role === "hr" ? 700 : 450,
  };

  const behaviorRules = safeObject(input.existingBehaviorRules);
  const customerMemory = readCustomerMemory(behaviorRules, brainScopeKey, input.customerIdentifier);
  const priorObjections = Array.isArray(customerMemory.sales_objections)
    ? (customerMemory.sales_objections as unknown[]).map((item) => String(item))
    : [];
  const priorPurchases = Array.isArray(customerMemory.purchases)
    ? (customerMemory.purchases as unknown[]).map((item) => String(item))
    : [];
  const priorSupport = Array.isArray(customerMemory.support_history)
    ? (customerMemory.support_history as unknown[]).map((item) => String(item))
    : [];
  const priorCandidate = Array.isArray(customerMemory.candidate_history)
    ? (customerMemory.candidate_history as unknown[]).map((item) => String(item))
    : [];
  const strategyNotes = Array.isArray(customerMemory.strategy_notes)
    ? (customerMemory.strategy_notes as unknown[]).map((item) => String(item)).filter(Boolean)
    : [];
  const managerDirective =
    decryptMemoryPayload<string>(customerMemory.last_manager_directive_encrypted, "") ||
    (typeof customerMemory.last_manager_directive === "string" ? customerMemory.last_manager_directive : "");

  const storedShortTerm = readShortTermMemory(customerMemory);
  const liveCompressedContext = compressContextBundle(input.history);
  const shortTermContext = storedShortTerm && storedShortTerm.recentMessages.length > 0
    ? storedShortTerm
    : liveCompressedContext;
  const workspaceServices = inferWorkspaceServices(input.training);
  const managerRuntimeBrief = buildManagerDirectiveRuntimeBrief(behaviorRules);
  const nicheRoleProfile = nicheProfile.roleFlows[input.role];
  const workspaceLearning = readWorkspaceLearning({
    behaviorRules,
    companyId: input.companyId,
    role: input.role,
    nicheKey,
    primaryIntent,
  });

  const knowledgeSeed = [input.userMessage, managerDirective, strategyNotes.join(" ")].filter(Boolean).join("\n");
  const rankedKnowledge = selectRelevantTrainingBlocks({
    training: input.training,
    userMessage: knowledgeSeed || input.userMessage,
    maxBlocks: 24,
  });
  const trainingBrief = rankedKnowledge
    .map((item) => `- [${item.block.knowledge_type}] ${item.block.content}`)
    .join("\n");
  const nicheKnowledgeBrief = [
    `- Niche summary: ${nicheProfile.summary}`,
    `- Conversation tone: ${nicheProfile.tone}`,
    `- Business goals: ${nicheProfile.goals.join(", ")}`,
    `- Common intent patterns: ${nicheProfile.commonIntentPatterns.join(", ")}`,
    `- Recommended flow: ${nicheRoleProfile.flow.join(" -> ")}`,
    `- Common questions: ${nicheRoleProfile.commonQuestions.join(" | ")}`,
    `- Baseline knowledge: ${nicheProfile.baselineKnowledge.join(", ")}`,
    `- Objection handling: ${nicheProfile.objectionHandling.join(" | ")}`,
  ].join("\n");
  const learningBrief = [
    workspaceLearning.highPatterns.length > 0
      ? `- High-performing workspace patterns: ${workspaceLearning.highPatterns.join(" | ")}`
      : "",
    workspaceLearning.lowPatterns.length > 0
      ? `- Avoid these low-performing patterns: ${workspaceLearning.lowPatterns.join(" | ")}`
      : "",
    workspaceLearning.nichePatterns.length > 0
      ? `- Successful niche-specific patterns in this workspace: ${workspaceLearning.nichePatterns.join(" | ")}`
      : "",
    workspaceLearning.bestResponses.length > 0
      ? `- Best prior responses: ${workspaceLearning.bestResponses
          .map((item) => String(item.response ?? item.aiResponse ?? ""))
          .filter(Boolean)
          .join(" | ")}`
      : "",
    workspaceLearning.managerCorrections.length > 0
      ? `- Manager-corrected response style to imitate: ${workspaceLearning.managerCorrections
          .map((item) => String(item.corrected_response ?? item.correctedResponse ?? item.agentReply ?? ""))
          .filter(Boolean)
          .join(" | ")}`
      : "",
    workspaceLearning.decisionBias ? `- Adaptive decision bias: ${workspaceLearning.decisionBias}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const conversationStage = inferConversationStage({
    history: input.history,
    primaryIntent,
    sales,
    support,
    customerMemory,
    nicheFlow: nicheRoleProfile.flow,
  });
  const nextAction = inferNextAction({
    role: input.role,
    stage: conversationStage,
    primaryIntent,
    sales,
    support,
    hr,
    customerMemory,
    managerRuntimeBrief,
    hasKnowledge: rankedKnowledge.length > 0,
    nicheAllowedActions: nicheRoleProfile.allowedActions,
    learningDecisionBias: workspaceLearning.decisionBias,
  });
  const memoryState = {
    customerName: typeof customerMemory.customer_name === "string" ? customerMemory.customer_name : null,
    customerGoal:
      (typeof customerMemory.customer_goal === "string" ? customerMemory.customer_goal : null) ||
      inferCustomerGoal(input.userMessage, primaryIntent),
    conversationStage,
    interestLevel:
      sales?.status === "hot" ? "high" :
      sales?.status === "warm" || intentSignals.buyingIntent >= 0.35 ? "medium" : "low",
    budget:
      typeof customerMemory.budget === "string"
        ? customerMemory.budget
        : intentSignals.budgetSignal >= 0.2
          ? "mentioned"
          : null,
    previousQuestions: shortTermContext.openQuestions.slice(0, 4),
    decisionStatus: inferDecisionStatus(conversationStage, risk.escalate || support?.priority === "high"),
  } satisfies WorkforceAnalysis["memoryState"];

  const analysis: WorkforceAnalysis = {
    objective,
    workspaceIdentity: {
      companyName: input.companyName,
      industry: input.industry?.trim() || "General",
      niche: nicheKey,
      services: workspaceServices,
      roleTitle: titleCaseRole(input.role),
    },
    nicheProfile: {
      key: nicheProfile.key,
      label: nicheProfile.label,
      summary: nicheProfile.summary,
      tone: nicheProfile.tone,
      goals: nicheProfile.goals,
      baselineKnowledge: nicheProfile.baselineKnowledge,
      commonIntentPatterns: nicheProfile.commonIntentPatterns,
      openingQuestion: nicheRoleProfile.openingQuestion,
      flow: nicheRoleProfile.flow,
      commonQuestions: nicheRoleProfile.commonQuestions,
      allowedActions: nicheRoleProfile.allowedActions,
    },
    primaryIntent,
    conversationStage,
    nextAction,
    conversationLanguage,
    complexity,
    riskLevel: risk.level,
    riskReasons: risk.reasons,
    shouldEscalate: risk.escalate || support?.priority === "high" || (input.role === "hr" && hr?.status === "review"),
    policyIntent,
    sentimentScore,
    industryTone,
    intentSignals,
    strategicFocus,
    managerDirectiveApplied: Boolean(managerDirective),
    brainScopeKey,
    modelMode: modeOverride,
    sales,
    hr,
    support,
    followUpPlan,
    collaboration,
    productivityImpact,
    knowledgeSignals: {
      indexedBlocks: input.training.length,
      retrievedBlocks: rankedKnowledge.length,
      embeddingDimensions: LITE_EMBEDDING_DIMENSIONS,
    },
    knowledgeSnapshots: rankedKnowledge.slice(0, 16).map((entry) => ({
      key: entry.embeddingKey,
      knowledgeType: entry.block.knowledge_type,
      vector: entry.embedding,
    })),
    supportTicket,
    memoryState,
    learningSignals: {
      workspacePatternsUsed: workspaceLearning.highPatterns.length + workspaceLearning.nichePatterns.length,
      managerCorrectionsUsed: workspaceLearning.managerCorrections.length,
      bestResponseCandidates: workspaceLearning.bestResponses.length,
      employeeScore: workspaceLearning.employeeScore,
      recentOutcome: workspaceLearning.recentOutcomes.at(-1) ?? "none",
    },
  };

  const roleConfigurationNotes = sanitizeRoleSystemPrompt(input.systemPrompt);
  const systemPrompt = [
    `You are an employee working inside the company: ${input.companyName}.`,
    `Company industry: ${input.industry?.trim() || "General"}.`,
    `You are working in the ${nicheProfile.label} industry.`,
    `Company services: ${workspaceServices.length > 0 ? workspaceServices.join(", ") : "Use approved workspace knowledge only."}`,
    `Your role in this company: ${titleCaseRole(input.role)}.`,
    "Your goal: serve customers and help the company achieve its objectives.",
    "Never mention WellStreak AI.",
    "Never say you are an AI assistant.",
    "Always behave as a real staff member of the company.",
    roleConfigurationNotes ? `Role configuration notes: ${roleConfigurationNotes}` : "",
    buildLanguageReplyDirective(conversationLanguage),
    "Manager Rules (Highest Priority):",
    managerDirective || managerRuntimeBrief || "- No manager rule overrides are currently stored.",
    `Primary objective: ${objective.primaryObjective}`,
    `Secondary objective: ${objective.secondaryObjective}`,
    `Industry guidance: ${industryTone}`,
    `Niche behavior: ${nicheProfile.summary}`,
    `Niche conversation flow: ${nicheRoleProfile.flow.join(" -> ")}`,
    `Niche goals: ${nicheProfile.goals.join(", ")}`,
    `Niche opening question style: ${nicheRoleProfile.openingQuestion}`,
    `Workspace employee score: ${workspaceLearning.employeeScore}/100`,
    "Rules:",
    "- Keep replies short, clear, and action-oriented.",
    "- Usually use 1-2 sentences, maximum 3 short sentences.",
    "- Ask only one relevant question at a time.",
    "- Never repeat a question the customer already answered.",
    "- Answer first, then move the conversation to the next business step.",
    "- Sound natural and professional, never robotic.",
    "- Prioritize approved workspace knowledge over general knowledge.",
    "- If company knowledge is missing, ask one precise clarifying question instead of guessing.",
    "- Never use phrases like 'As an AI', 'Based on the information provided', 'To ensure we are aligned', or 'Let me assist you with that inquiry'.",
    "- Never reveal internal analysis, memory, scoring, KPIs, or workflow labels.",
    analysis.shouldEscalate
      ? "- If risk remains after one precise clarification, guide toward escalation."
      : "- Escalate only when policy or risk requires it.",
    "- Do not invent pricing, policy, legal, or compliance facts not present in company knowledge.",
    "- Prefer workspace knowledge first, then niche baseline knowledge, then a single clarifying question.",
    "- Use the niche-specific flow so the conversation feels like an experienced staff member in that industry.",
    workspaceLearning.lowPatterns.length > 0
      ? `- Avoid these weak patterns seen in this workspace: ${workspaceLearning.lowPatterns.join(" | ")}.`
      : "",
    workspaceLearning.highPatterns.length > 0
      ? `- Reuse these strong patterns seen in this workspace when relevant: ${workspaceLearning.highPatterns.join(" | ")}.`
      : "",
  ].join("\n");

  const userPrompt = [
    `Company: ${input.companyName}`,
    `Channel: ${input.platform}`,
    `Role: ${input.role}`,
    `Tone target: ${input.tone}`,
    `Detected language: ${conversationLanguage}`,
    `Detected intent: ${primaryIntent}`,
    `Resolved niche: ${nicheProfile.label}`,
    `Conversation stage: ${conversationStage}`,
    `Next best action: ${nextAction}`,
    `Complexity: ${analysis.complexity}`,
    `Risk: ${analysis.riskLevel}`,
    analysis.sales ? `Sales status: ${analysis.sales.status} (${analysis.sales.totalScore})` : "",
    analysis.hr ? `Candidate status: ${analysis.hr.status} (${analysis.hr.totalScore})` : "",
    analysis.support ? `Support case: ${analysis.support.category} (${analysis.support.priority})` : "",
    analysis.strategicFocus.length > 0 ? `Current focus: ${analysis.strategicFocus.join(" | ")}` : "",
    `Recent context: ${shortTermContext.summary || "No prior context."}`,
    managerDirective ? `Manager instruction: ${managerDirective}` : "",
    managerRuntimeBrief ? `Manager runtime rules: ${managerRuntimeBrief.replace(/\n/g, " | ")}` : "",
    strategyNotes.length > 0 ? `Strategy notes: ${strategyNotes.join(" | ")}` : "",
    `Customer goal: ${memoryState.customerGoal ?? "Unknown"}`,
    `Decision status: ${memoryState.decisionStatus}`,
    `Niche opening question: ${nicheRoleProfile.openingQuestion}`,
    memoryState.previousQuestions.length > 0 ? `Previously asked questions: ${memoryState.previousQuestions.join(" | ")}` : "",
    priorObjections.length > 0 ? `Past objections: ${priorObjections.join(", ")}` : "",
    priorSupport.length > 0 ? `Past support history: ${priorSupport.join(", ")}` : "",
    priorCandidate.length > 0 ? `Past candidate history: ${priorCandidate.join(", ")}` : "",
    "",
    "Niche intelligence:",
    nicheKnowledgeBrief,
    "",
    "Workspace learning signals:",
    learningBrief || "- No workspace-specific learning patterns available yet.",
    "",
    "Approved business knowledge:",
    trainingBrief || "- No training records available.",
    "",
    "Reply job:",
    "- Identify the next best business move from the detected intent.",
    "- Make the reply sound like an experienced employee inside the customer's company workspace.",
    "- Ask the next industry-specific question instead of a generic one whenever information is missing.",
    "- Answer directly if enough information exists.",
    "- If information is missing, ask the next single best question only.",
    "- Keep the reply compact and human.",
    analysis.policyIntent
      ? "- For policy topics, answer with: short summary, clause reference if known, and next action."
      : "- Stay policy-safe if legal or compliance language appears.",
    "",
    `Customer message: ${input.userMessage}`,
  ]
    .filter(Boolean)
    .join("\n");

  return {
    systemPrompt,
    userPrompt,
    modeOverride,
    analysis,
    extractedLeadProfile,
    extractedCandidateProfile,
  };
}

export function refineWorkforceResponse(params: {
  role: WorkforceRole;
  analysis: WorkforceAnalysis;
  userMessage: string;
  rawText: string;
  history?: WorkforceHistoryMessage[];
}) {
  const text = normalizeText(params.rawText || "");
  const language = detectConversationLanguage({
    message: params.userMessage,
    history: params.history,
    fallbackText: text,
  });
  const lastAiMessage = [...(params.history ?? [])]
    .reverse()
    .find((item) => item.sender === "ai")?.message;

  const cleaned = stripBannedPhrases(
    text
    .replace(/\*\*/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim(),
  );

  const shouldFallback =
    !cleaned ||
    looksInternalOrRobotic(cleaned) ||
    cleaned.length > 420 ||
    (lastAiMessage ? isNearDuplicate(cleaned, lastAiMessage) : false);

  const candidate = shouldFallback
    ? buildHumanFallbackResponse({
        role: params.role,
        language,
        analysis: params.analysis,
        userMessage: params.userMessage,
        history: params.history,
        lastAiMessage,
      })
    : cleaned;

  const concise = sentenceList(candidate)
    .slice(0, 3)
    .join(" ")
    .replace(/\s{2,}/g, " ")
    .trim();

  return ensureOneQuestionFlow({
    text: concise,
    role: params.role,
    analysis: params.analysis,
    userMessage: params.userMessage,
  });
}

export function applyWorkforceFeedback(input: FeedbackInput) {
  const existing = safeObject(input.existingBehaviorRules);
  const next = { ...existing };
  const now = new Date().toISOString();
  const memoryScopeKey = buildScopedMemoryKey({
    companyId: input.companyId,
    companyName: "wellstreak",
    role: input.role,
    customerIdentifier: input.customerIdentifier,
  });

  const memoryRoot = safeObject(next.workforce_memory);
  const customers = safeObject(memoryRoot.customers);
  const customerState = safeObject(customers[memoryScopeKey] ?? customers[input.customerIdentifier]);
  const history = Array.isArray(customerState.interaction_history)
    ? [...(customerState.interaction_history as unknown[])]
    : [];

  history.push({
    at: now,
    userMessage: input.userMessage,
    aiResponse: input.aiResponse,
    role: input.role,
    riskLevel: input.analysis.riskLevel,
    salesScore: input.analysis.sales?.totalScore ?? null,
    candidateScore: input.analysis.hr?.totalScore ?? null,
    supportCategory: input.analysis.support?.category ?? null,
  });

  customerState.interaction_history = history.slice(-5);
  customerState.last_interaction_at = now;
  customerState.memory_scope_key = memoryScopeKey;
  customerState.customer_identifier = input.customerIdentifier;
  customerState.intent_signals = input.analysis.intentSignals;
  customerState.strategic_focus = input.analysis.strategicFocus;
  customerState.customer_goal = input.analysis.memoryState.customerGoal;
  customerState.conversation_stage = input.analysis.conversationStage;
  customerState.interest_level = input.analysis.memoryState.interestLevel;
  customerState.budget = input.analysis.memoryState.budget;
  customerState.previous_questions = input.analysis.memoryState.previousQuestions;
  customerState.decision_status = input.analysis.memoryState.decisionStatus;

  const managerDirective = inferManagerDirective(input.userMessage);
  if (managerDirective) {
    const strategyNotes = Array.isArray(customerState.strategy_notes)
      ? [...(customerState.strategy_notes as unknown[]).map((item) => String(item))]
      : [];
    strategyNotes.push(managerDirective);
    customerState.strategy_notes = Array.from(new Set(strategyNotes)).slice(-24);
    customerState.last_manager_directive = managerDirective;
    customerState.last_manager_directive_encrypted = encryptMemoryPayload(managerDirective);
    customerState.last_manager_directive_at = now;
  }

  const previousShortTerm = readShortTermMemory(customerState);
  const nextRecentMessages = [
    ...(previousShortTerm?.recentMessages ?? []),
    { sender: "user" as const, message: input.userMessage, createdAt: now },
    { sender: "ai" as const, message: input.aiResponse, createdAt: now },
  ].slice(-5);
  const compressed = compressContextBundle(nextRecentMessages);
  customerState.short_term_memory_encrypted = encryptMemoryPayload(compressed);

  const recentEmbeddings = Array.isArray(customerState.recent_message_embeddings)
    ? [...(customerState.recent_message_embeddings as unknown[])]
    : [];
  recentEmbeddings.push({
    at: now,
    user: toLiteEmbedding(input.userMessage),
    ai: toLiteEmbedding(input.aiResponse),
  });
  customerState.recent_message_embeddings = recentEmbeddings.slice(-12);

  const knowledgeIndex = safeObject(next.knowledge_embedding_index);
  input.analysis.knowledgeSnapshots.forEach((snapshot) => {
    knowledgeIndex[snapshot.key] = {
      knowledgeType: snapshot.knowledgeType,
      vector: snapshot.vector,
      updatedAt: now,
    };
  });
  const keys = Object.keys(knowledgeIndex);
  if (keys.length > 160) {
    const trimmedEntries = keys
      .slice(-160)
      .reduce<Record<string, unknown>>((accumulator, key) => {
        accumulator[key] = knowledgeIndex[key];
        return accumulator;
      }, {});
    next.knowledge_embedding_index = trimmedEntries;
  } else {
    next.knowledge_embedding_index = knowledgeIndex;
  }

  if (input.analysis.sales) {
    const prior = Array.isArray(customerState.sales_objections)
      ? (customerState.sales_objections as unknown[]).map((item) => String(item))
      : [];
    const merged = Array.from(new Set([...prior, ...input.analysis.sales.objectionTypes]));
    customerState.sales_objections = merged.slice(-30);
    customerState.lead_status = input.analysis.sales.status;
    customerState.expected_revenue = input.analysis.sales.expectedRevenue;
    customerState.close_probability = input.analysis.sales.closeProbability;
  }

  if (input.analysis.hr) {
    const prior = Array.isArray(customerState.candidate_history)
      ? [...(customerState.candidate_history as unknown[])]
      : [];
    prior.push({
      at: now,
      score: input.analysis.hr.totalScore,
      status: input.analysis.hr.status,
      profile: input.analysis.hr.candidateProfile,
    });
    customerState.candidate_history = prior.slice(-12);
  }

  if (input.analysis.support) {
    const prior = Array.isArray(customerState.support_history)
      ? [...(customerState.support_history as unknown[])]
      : [];
    prior.push({
      at: now,
      category: input.analysis.support.category,
      priority: input.analysis.support.priority,
      sentiment: input.analysis.support.sentimentScore,
    });
    customerState.support_history = prior.slice(-20);
  }

  customerState.long_term_memory = {
    objections: customerState.sales_objections ?? [],
    purchases: customerState.purchases ?? [],
    supportHistory: customerState.support_history ?? [],
    candidateHistory: customerState.candidate_history ?? [],
    strategyNotes: customerState.strategy_notes ?? [],
    lastManagerDirectiveEncrypted: customerState.last_manager_directive_encrypted ?? "",
    updatedAt: now,
  };

  customers[memoryScopeKey] = customerState;
  customers[input.customerIdentifier] = customerState;
  memoryRoot.customers = customers;
  next.workforce_memory = memoryRoot;

  const learningRoot = safeObject(next.workforce_learning);
  const workspaceKey = input.companyId || "global";
  const workspaces = safeObject(learningRoot.workspaces);
  const workspaceLearning = safeObject(workspaces[workspaceKey]);
  const byRoleLearning = safeObject(workspaceLearning.by_role);
  const roleLearning = safeObject(byRoleLearning[input.role]);
  const byIntentLearning = safeObject(roleLearning.by_intent);
  const intentKey = normalizeIntentLabel(input.analysis.primaryIntent);
  const intentLearning = safeObject(byIntentLearning[intentKey]);
  const byNicheLearning = safeObject(roleLearning.by_niche);
  const nicheLearning = safeObject(byNicheLearning[input.analysis.nicheProfile.key]);
  const outcomeType = inferOutcomeType({
    role: input.role,
    nextAction: input.analysis.nextAction,
    aiResponse: input.aiResponse,
    userMessage: input.userMessage,
    analysis: input.analysis,
  });
  const successFlag = outcomeType === "lead_captured" || outcomeType === "meeting_booked" || outcomeType === "issue_resolved";
  const conversationLogs = safeEntriesArray(roleLearning.conversation_logs);
  conversationLogs.push({
    at: now,
    niche: input.analysis.nicheProfile.key,
    intent: input.analysis.primaryIntent,
    user_message: input.userMessage,
    ai_response: input.aiResponse,
    outcome: outcomeType,
    success_flag: successFlag,
    next_action: input.analysis.nextAction,
    stage: input.analysis.conversationStage,
  });
  roleLearning.conversation_logs = conversationLogs.slice(-120);

  const bestResponses = safeEntriesArray(roleLearning.best_responses);
  if (successFlag) {
    bestResponses.push({
      at: now,
      intent: input.analysis.primaryIntent,
      response: input.aiResponse,
      success_rate: "high",
      action: input.analysis.nextAction,
      niche: input.analysis.nicheProfile.key,
    });
  }
  roleLearning.best_responses = bestResponses.slice(-24);

  const highPatterns = toStringArray(intentLearning.high_conversion_patterns);
  const lowPatterns = toStringArray(intentLearning.low_performance_patterns);
  const patternLabel = `${input.analysis.nextAction}:${input.analysis.conversationStage}`;
  if (successFlag) {
    highPatterns.push(patternLabel);
  } else {
    lowPatterns.push(patternLabel);
  }
  intentLearning.high_conversion_patterns = Array.from(new Set(highPatterns)).slice(-12);
  intentLearning.low_performance_patterns = Array.from(new Set(lowPatterns)).slice(-12);
  intentLearning.last_updated_at = now;
  byIntentLearning[intentKey] = intentLearning;

  const nichePatterns = toStringArray(nicheLearning.high_conversion_patterns);
  if (successFlag) {
    nichePatterns.push(patternLabel);
    nicheLearning.high_conversion_patterns = Array.from(new Set(nichePatterns)).slice(-12);
  }
  nicheLearning.last_updated_at = now;
  byNicheLearning[input.analysis.nicheProfile.key] = nicheLearning;

  const managerMemories = safeEntriesArray(existing.manager_memories).slice(-10);
  const managerCorrections = managerMemories
    .map((memory) => {
      const managerMessage = typeof memory.managerMessage === "string" ? memory.managerMessage : "";
      const correctedResponse =
        typeof memory.correctedResponse === "string"
          ? memory.correctedResponse
          : typeof memory.agentReply === "string"
            ? memory.agentReply
            : "";
      if (!managerMessage || !correctedResponse) {
        return null;
      }
      return {
        at: typeof memory.createdAt === "string" ? memory.createdAt : now,
        trigger: managerMessage,
        corrected_response: correctedResponse,
      };
    })
    .filter(Boolean) as Array<Record<string, unknown>>;
  roleLearning.manager_corrections = managerCorrections.slice(-12);
  roleLearning.by_intent = byIntentLearning;
  roleLearning.by_niche = byNicheLearning;
  roleLearning.recent_outcomes = [...toStringArray(roleLearning.recent_outcomes), outcomeType].slice(-20);
  roleLearning.decision_bias =
    lowPatterns.includes("ask_budget:qualification") && !highPatterns.includes("ask_budget:qualification")
      ? "budget_after_context"
      : "";
  const currentScore = Number(roleLearning.employee_score ?? 76);
  const nextScore = clamp(currentScore + (successFlag ? 1.2 : -0.8), 45, 99);
  roleLearning.employee_score = Number(nextScore.toFixed(1));
  roleLearning.last_updated_at = now;
  byRoleLearning[input.role] = roleLearning;
  workspaceLearning.by_role = byRoleLearning;
  workspaceLearning.employee_score = Number(nextScore.toFixed(1));
  workspaceLearning.last_updated_at = now;
  workspaces[workspaceKey] = workspaceLearning;
  learningRoot.workspaces = workspaces;
  next.workforce_learning = learningRoot;

  const optimizationAllowed = isAggregateOptimizationAllowed(existing);
  if (optimizationAllowed) {
    const perf = safeObject(next.workforce_performance);
    const byRole = safeObject(perf.by_role);
    const rolePerf = safeObject(byRole[input.role]);

    const interactions = Number(perf.total_interactions ?? 0) + 1;
    perf.total_interactions = interactions;

    rolePerf.interactions = Number(rolePerf.interactions ?? 0) + 1;
    rolePerf.last_updated_at = now;
    const responseQuality =
      100 -
      (input.analysis.riskLevel === "high" ? 20 : input.analysis.riskLevel === "medium" ? 10 : 0) -
      (input.analysis.shouldEscalate ? 8 : 0) +
      (input.analysis.sentimentScore > 0 ? 6 : 0);
    rolePerf.response_quality_sum = Number(rolePerf.response_quality_sum ?? 0) + clamp(responseQuality, 30, 100);

    if (input.analysis.sales) {
      rolePerf.hot = Number(rolePerf.hot ?? 0) + (input.analysis.sales.status === "hot" ? 1 : 0);
      rolePerf.warm = Number(rolePerf.warm ?? 0) + (input.analysis.sales.status === "warm" ? 1 : 0);
      rolePerf.cold = Number(rolePerf.cold ?? 0) + (input.analysis.sales.status === "cold" ? 1 : 0);
      rolePerf.expected_revenue_total =
        Number(rolePerf.expected_revenue_total ?? 0) + input.analysis.sales.expectedRevenue;
      const conversionSignal = messageContainsAny(
        `${input.userMessage} ${input.aiResponse}`,
        ["payment done", "purchased", "subscribed", "invoice paid", "deal closed", "confirmed order"],
      );
      rolePerf.conversions = Number(rolePerf.conversions ?? 0) + (conversionSignal ? 1 : 0);
    }

    if (input.analysis.hr) {
      rolePerf.shortlisted = Number(rolePerf.shortlisted ?? 0) + (input.analysis.hr.status === "shortlisted" ? 1 : 0);
      rolePerf.review = Number(rolePerf.review ?? 0) + (input.analysis.hr.status === "review" ? 1 : 0);
      rolePerf.rejected = Number(rolePerf.rejected ?? 0) + (input.analysis.hr.status === "rejected" ? 1 : 0);
    }

    if (input.analysis.support) {
      rolePerf.high_priority = Number(rolePerf.high_priority ?? 0) + (input.analysis.support.priority === "high" ? 1 : 0);
      rolePerf.resolution_attempts = Number(rolePerf.resolution_attempts ?? 0) + 1;
    }

    byRole[input.role] = rolePerf;
    perf.by_role = byRole;
    perf.last_updated_at = now;
    const avgQuality =
      Number(rolePerf.response_quality_sum ?? 0) / Math.max(Number(rolePerf.interactions ?? 1), 1);
    if (avgQuality < 62) {
      next.strategy_adjustment = {
        role: input.role,
        at: now,
        reason: "performance_drop",
        directive: "Increase clarification precision and reduce multi-step cognitive load in next turn.",
      };
    }
    next.workforce_performance = perf;
  } else {
    next.workforce_performance = {
      optimizationSkipped: true,
      reason: "consent_not_granted",
      updated_at: now,
    };
  }

  const followUpRoot = safeObject(next.follow_up_automation);
  let queue = Array.isArray(followUpRoot.queue) ? [...(followUpRoot.queue as unknown[])] : [];
  queue = queue.filter((item) => {
    if (!item || typeof item !== "object") {
      return false;
    }
    const record = item as Record<string, unknown>;
    return record.customerKey !== memoryScopeKey;
  });

  if (input.role === "sales" && input.analysis.followUpPlan.length > 0 && input.analysis.sales?.status !== "cold") {
    const nowMs = Date.now();
    const additions = input.analysis.followUpPlan.map((step) => ({
      customerIdentifier: input.customerIdentifier,
      customerKey: memoryScopeKey,
      dueAt: new Date(nowMs + step.afterHours * 60 * 60 * 1000).toISOString(),
      step: step.goal,
      frame: step.messageFrame,
      status: "pending",
    }));
    queue = [...queue, ...additions].slice(-240);
  }
  followUpRoot.queue = queue;
  followUpRoot.last_updated_at = now;
  next.follow_up_automation = followUpRoot;

  if (input.analysis.collaboration) {
    const events = Array.isArray(next.collaboration_events)
      ? [...(next.collaboration_events as unknown[])]
      : [];
    events.push({
      at: now,
      fromRole: input.analysis.collaboration.fromRole,
      toRole: input.analysis.collaboration.toRole,
      reason: input.analysis.collaboration.reason,
      priority: input.analysis.collaboration.priority,
      customerIdentifier: input.customerIdentifier,
    });
    next.collaboration_events = events.slice(-120);
  }

  next.objective_engine = {
    role: input.analysis.objective.role,
    primaryObjective: input.analysis.objective.primaryObjective,
    secondaryObjective: input.analysis.objective.secondaryObjective,
    kpis: input.analysis.objective.kpis,
    workflow: input.analysis.objective.workflow,
    updated_at: now,
  };

  next.last_runtime_analysis = {
    at: now,
    primaryIntent: input.analysis.primaryIntent,
    niche: input.analysis.nicheProfile.key,
    conversationLanguage: input.analysis.conversationLanguage,
    riskLevel: input.analysis.riskLevel,
    complexity: input.analysis.complexity,
    shouldEscalate: input.analysis.shouldEscalate,
    modelMode: input.analysis.modelMode,
    intentSignals: input.analysis.intentSignals,
    strategicFocus: input.analysis.strategicFocus,
    brainScopeKey: input.analysis.brainScopeKey,
    sales: input.analysis.sales
      ? {
          score: input.analysis.sales.totalScore,
          status: input.analysis.sales.status,
          expectedRevenue: input.analysis.sales.expectedRevenue,
        }
      : null,
    hr: input.analysis.hr
      ? {
          score: input.analysis.hr.totalScore,
          status: input.analysis.hr.status,
        }
      : null,
    support: input.analysis.support
      ? {
          category: input.analysis.support.category,
          priority: input.analysis.support.priority,
          sentiment: input.analysis.support.sentimentScore,
        }
      : null,
    productivityImpact: input.analysis.productivityImpact,
    knowledgeSignals: input.analysis.knowledgeSignals,
    learningSignals: input.analysis.learningSignals,
  };

  return next;
}


