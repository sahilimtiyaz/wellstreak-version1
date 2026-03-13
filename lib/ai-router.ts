import crypto from "node:crypto";
import { supabaseServer } from "@/lib/supabase-server";

export type AiProvider = "openai" | "gemini" | "groq" | "anthropic";
export type AiOptimizationMode = "cost_optimized" | "speed_optimized" | "accuracy_optimized";

type ProviderAttempt = {
  provider: AiProvider;
  model: string;
  stage: "primary" | "backup" | "free" | "fallback";
  error?: string;
  latencyMs?: number;
};

type TokenUsage = {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
};

type ProviderResult = {
  text: string;
  provider: AiProvider;
  model: string;
  usage: TokenUsage;
  latencyMs: number;
};

type RouteInput = {
  companyId: string;
  systemPrompt: string;
  userPrompt: string;
  modeOverride?: AiOptimizationMode;
  metadata?: Record<string, unknown>;
};

type RoutingComplexity = "low" | "medium" | "high";

export type RouteOutput = {
  text: string;
  provider: AiProvider | "none";
  model: string;
  mode: AiOptimizationMode;
  attempts: ProviderAttempt[];
  usage: TokenUsage;
  estimatedCostUsd: number;
  fallbackUsed: boolean;
};

type ModelMap = {
  accuracy: string[];
  speed: string[];
  cost: string[];
  free: string[];
};

const PROVIDER_MODELS: Record<AiProvider, ModelMap> = {
  openai: {
    accuracy: ["gpt-4o", "gpt-4.1", "gpt-4o-mini"],
    speed: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4.1-nano"],
    cost: ["gpt-4.1-nano", "gpt-4o-mini"],
    free: ["gpt-4.1-nano", "gpt-4o-mini"],
  },
  gemini: {
    accuracy: ["gemini-2.5-pro", "gemini-2.5-flash", "gemini-1.5-pro"],
    speed: ["gemini-2.5-flash", "gemini-2.5-flash-lite", "gemini-1.5-flash"],
    cost: ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-1.5-flash"],
    free: ["gemini-2.5-flash-lite", "gemini-1.5-flash"],
  },
  groq: {
    accuracy: ["llama-3.3-70b-versatile", "openai/gpt-oss-120b", "llama-3.1-8b-instant"],
    speed: ["llama-3.1-8b-instant", "llama-3.3-70b-versatile"],
    cost: ["llama-3.1-8b-instant", "llama-3.3-70b-versatile"],
    free: ["llama-3.1-8b-instant", "llama-3.3-70b-versatile"],
  },
  anthropic: {
    accuracy: ["claude-sonnet-4-20250514", "claude-3-7-sonnet-latest", "claude-3-5-sonnet-latest"],
    speed: ["claude-3-5-haiku-latest", "claude-3-haiku-20240307"],
    cost: ["claude-3-5-haiku-latest", "claude-3-haiku-20240307"],
    free: ["claude-3-5-haiku-latest", "claude-3-haiku-20240307"],
  },
};

const MODEL_PRICING_USD_PER_1M: Record<string, { input: number; output: number }> = {
  "gpt-4o": { input: 5, output: 15 },
  "gpt-4o-mini": { input: 0.15, output: 0.6 },
  "gemini-1.5-pro": { input: 3.5, output: 10.5 },
  "gemini-1.5-flash": { input: 0.35, output: 1.05 },
  "llama-3.1-70b-versatile": { input: 0.59, output: 0.79 },
  "llama-3.1-8b-instant": { input: 0.05, output: 0.08 },
  "claude-3-5-sonnet-latest": { input: 3, output: 15 },
  "claude-3-5-haiku-latest": { input: 0.8, output: 4 },
};

const DEFAULT_PROVIDER_TIMEOUT_MS = 20_000;
const DEFAULT_PROVIDER_COOLDOWN_MS = 60_000;
const DEFAULT_RESPONSE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_STANDARD_PROMPT_TOKENS = 800;
const DEFAULT_PREMIUM_PROMPT_TOKENS = 1500;
const DEFAULT_MAX_CACHE_ENTRIES = 3000;
const providerCooldownUntil = new Map<AiProvider, number>();
const responseCache = new Map<string, { expiresAt: number; output: RouteOutput; createdAt: number }>();

function parseModelList(value: string | undefined, fallback: string[]) {
  if (!value) {
    return fallback;
  }
  const parsed = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return parsed.length > 0 ? Array.from(new Set(parsed)) : fallback;
}

function resolveProviderModels(): Record<AiProvider, ModelMap> {
  return {
    openai: {
      accuracy: parseModelList(process.env.AI_MODELS_OPENAI_ACCURACY, PROVIDER_MODELS.openai.accuracy),
      speed: parseModelList(process.env.AI_MODELS_OPENAI_SPEED, PROVIDER_MODELS.openai.speed),
      cost: parseModelList(process.env.AI_MODELS_OPENAI_COST, PROVIDER_MODELS.openai.cost),
      free: parseModelList(process.env.AI_MODELS_OPENAI_FREE, PROVIDER_MODELS.openai.free),
    },
    gemini: {
      accuracy: parseModelList(process.env.AI_MODELS_GEMINI_ACCURACY, PROVIDER_MODELS.gemini.accuracy),
      speed: parseModelList(process.env.AI_MODELS_GEMINI_SPEED, PROVIDER_MODELS.gemini.speed),
      cost: parseModelList(process.env.AI_MODELS_GEMINI_COST, PROVIDER_MODELS.gemini.cost),
      free: parseModelList(process.env.AI_MODELS_GEMINI_FREE, PROVIDER_MODELS.gemini.free),
    },
    groq: {
      accuracy: parseModelList(process.env.AI_MODELS_GROQ_ACCURACY, PROVIDER_MODELS.groq.accuracy),
      speed: parseModelList(process.env.AI_MODELS_GROQ_SPEED, PROVIDER_MODELS.groq.speed),
      cost: parseModelList(process.env.AI_MODELS_GROQ_COST, PROVIDER_MODELS.groq.cost),
      free: parseModelList(process.env.AI_MODELS_GROQ_FREE, PROVIDER_MODELS.groq.free),
    },
    anthropic: {
      accuracy: parseModelList(process.env.AI_MODELS_ANTHROPIC_ACCURACY, PROVIDER_MODELS.anthropic.accuracy),
      speed: parseModelList(process.env.AI_MODELS_ANTHROPIC_SPEED, PROVIDER_MODELS.anthropic.speed),
      cost: parseModelList(process.env.AI_MODELS_ANTHROPIC_COST, PROVIDER_MODELS.anthropic.cost),
      free: parseModelList(process.env.AI_MODELS_ANTHROPIC_FREE, PROVIDER_MODELS.anthropic.free),
    },
  };
}

function resolveProviderTimeoutMs() {
  const parsed = Number.parseInt(process.env.AI_PROVIDER_TIMEOUT_MS ?? "", 10);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_PROVIDER_TIMEOUT_MS;
  }
  return Math.min(Math.max(parsed, 3_000), 120_000);
}

function resolveProviderCooldownMs() {
  const parsed = Number.parseInt(process.env.AI_PROVIDER_COOLDOWN_MS ?? "", 10);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_PROVIDER_COOLDOWN_MS;
  }
  return Math.min(Math.max(parsed, 5_000), 10 * 60_000);
}

function resolveResponseCacheEnabled() {
  return String(process.env.AI_RESPONSE_CACHE_ENABLED ?? "true").toLowerCase() !== "false";
}

function resolveResponseCacheTtlMs() {
  const parsed = Number.parseInt(process.env.AI_RESPONSE_CACHE_TTL_MS ?? "", 10);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_RESPONSE_CACHE_TTL_MS;
  }
  return Math.min(Math.max(parsed, 60_000), 7 * 24 * 60 * 60 * 1000);
}

function resolvePromptTokenBudget(mode: AiOptimizationMode) {
  const standard = Number.parseInt(process.env.AI_MAX_TOKENS_STANDARD ?? "", 10);
  const premium = Number.parseInt(process.env.AI_MAX_TOKENS_PREMIUM ?? "", 10);
  const resolvedStandard = Number.isFinite(standard) ? Math.min(Math.max(standard, 200), 4000) : DEFAULT_STANDARD_PROMPT_TOKENS;
  const resolvedPremium = Number.isFinite(premium) ? Math.min(Math.max(premium, 400), 8000) : DEFAULT_PREMIUM_PROMPT_TOKENS;
  return mode === "accuracy_optimized" ? resolvedPremium : resolvedStandard;
}

function normalizeForCache(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function hashCachePayload(payload: string) {
  return crypto.createHash("sha256").update(payload).digest("hex");
}

function estimatePromptTokens(text: string) {
  return Math.ceil(text.length / 4);
}

function trimToTokenBudget(text: string, allowedTokens: number) {
  const allowedChars = Math.max(allowedTokens * 4, 200);
  if (text.length <= allowedChars) {
    return text;
  }
  const head = Math.floor(allowedChars * 0.72);
  const tail = Math.max(allowedChars - head - 28, 120);
  return `${text.slice(0, head)}\n...[context-compressed]...\n${text.slice(-tail)}`;
}

function enforcePromptBudget(input: RouteInput, mode: AiOptimizationMode) {
  const maxPromptTokens = resolvePromptTokenBudget(mode);
  const systemTokens = estimatePromptTokens(input.systemPrompt);
  const userTokens = estimatePromptTokens(input.userPrompt);
  const estimatedPromptTokens = systemTokens + userTokens;
  if (estimatedPromptTokens <= maxPromptTokens) {
    return {
      adjustedInput: input,
      estimatedPromptTokens,
      maxPromptTokens,
      trimmed: false,
    };
  }
  const allowedUserTokens = Math.max(maxPromptTokens - systemTokens - 40, 120);
  const trimmedUserPrompt = trimToTokenBudget(input.userPrompt, allowedUserTokens);
  return {
    adjustedInput: {
      ...input,
      userPrompt: trimmedUserPrompt,
    },
    estimatedPromptTokens: systemTokens + estimatePromptTokens(trimmedUserPrompt),
    maxPromptTokens,
    trimmed: true,
  };
}

function buildCacheKeys(input: RouteInput, mode: AiOptimizationMode) {
  const exactPayload = `${input.companyId}|${mode}|${input.systemPrompt}|${input.userPrompt}`;
  const loosePayload = `${input.companyId}|${mode}|${normalizeForCache(input.userPrompt)}`;
  return {
    exact: hashCachePayload(exactPayload),
    loose: hashCachePayload(loosePayload),
  };
}

function pruneCacheIfNeeded() {
  if (responseCache.size <= DEFAULT_MAX_CACHE_ENTRIES) {
    return;
  }
  const now = Date.now();
  for (const [key, entry] of responseCache.entries()) {
    if (entry.expiresAt <= now) {
      responseCache.delete(key);
    }
  }
  if (responseCache.size <= DEFAULT_MAX_CACHE_ENTRIES) {
    return;
  }
  const sorted = [...responseCache.entries()].sort((left, right) => left[1].createdAt - right[1].createdAt);
  const excess = responseCache.size - DEFAULT_MAX_CACHE_ENTRIES;
  sorted.slice(0, excess).forEach(([key]) => responseCache.delete(key));
}

function getCachedResponse(keys: { exact: string; loose: string }) {
  const now = Date.now();
  const exact = responseCache.get(keys.exact);
  if (exact && exact.expiresAt > now) {
    return exact.output;
  }
  const loose = responseCache.get(keys.loose);
  if (loose && loose.expiresAt > now) {
    return loose.output;
  }
  return null;
}

function storeCachedResponse(keys: { exact: string; loose: string }, output: RouteOutput) {
  const ttl = resolveResponseCacheTtlMs();
  const expiresAt = Date.now() + ttl;
  const entry = {
    expiresAt,
    output,
    createdAt: Date.now(),
  };
  responseCache.set(keys.exact, entry);
  responseCache.set(keys.loose, entry);
  pruneCacheIfNeeded();
}

function isProviderOnCooldown(provider: AiProvider) {
  const until = providerCooldownUntil.get(provider) ?? 0;
  return until > Date.now();
}

function shouldCooldownProvider(error: unknown) {
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    message.includes("429") ||
    message.includes("rate limit") ||
    message.includes("insufficient_quota") ||
    message.includes("quota") ||
    message.includes("billing") ||
    message.includes("credit") ||
    message.includes("exceeded your current quota")
  );
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

function shouldAbortProviderOnError(error: unknown) {
  const message = (error instanceof Error ? error.message : String(error)).toLowerCase();
  return (
    message.includes("401") ||
    message.includes("403") ||
    message.includes("invalid api key") ||
    message.includes("invalid_api_key") ||
    message.includes("unauthorized") ||
    message.includes("permission denied") ||
    message.includes("not configured")
  );
}

function isProviderConfigured(provider: AiProvider) {
  const enabledFlag =
    provider === "openai"
      ? process.env.AI_PROVIDER_OPENAI_ENABLED
      : provider === "gemini"
        ? process.env.AI_PROVIDER_GEMINI_ENABLED
        : provider === "groq"
          ? process.env.AI_PROVIDER_GROQ_ENABLED
          : process.env.AI_PROVIDER_ANTHROPIC_ENABLED;

  if (typeof enabledFlag === "string" && enabledFlag.toLowerCase() === "false") {
    return false;
  }

  if (provider === "openai") {
    return Boolean(process.env.OPENAI_API_KEY);
  }
  if (provider === "gemini") {
    return Boolean(process.env.GEMINI_API_KEY);
  }
  if (provider === "groq") {
    return Boolean(process.env.GROQ_API_KEY);
  }
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

function modeToKey(mode: AiOptimizationMode): keyof ModelMap {
  if (mode === "accuracy_optimized") {
    return "accuracy";
  }
  if (mode === "cost_optimized") {
    return "cost";
  }
  return "speed";
}

function estimateCostUsd(model: string, usage: TokenUsage) {
  const pricing = MODEL_PRICING_USD_PER_1M[model];
  if (!pricing) {
    return 0;
  }
  const promptCost = (usage.promptTokens / 1_000_000) * pricing.input;
  const completionCost = (usage.completionTokens / 1_000_000) * pricing.output;
  return Number((promptCost + completionCost).toFixed(6));
}

async function getCompanyModelPreference(companyId: string) {
  const { data } = await supabaseServer
    .from("ai_model_preferences")
    .select("mode, primary_provider, backup_provider, free_provider")
    .eq("company_id", companyId)
    .maybeSingle();

  return {
    mode: (data?.mode as AiOptimizationMode | null) ?? "speed_optimized",
    primaryProvider: (data?.primary_provider as AiProvider | null) ?? "groq",
    backupProvider: (data?.backup_provider as AiProvider | null) ?? "gemini",
    freeProvider: (data?.free_provider as AiProvider | null) ?? "groq",
  };
}

function buildProviderOrder(mode: AiOptimizationMode, pinned?: {
  primaryProvider: AiProvider | null;
  backupProvider: AiProvider | null;
  freeProvider: AiProvider | null;
}, taskSeed?: AiProvider[]): AiProvider[] {
  const byMode: Record<AiOptimizationMode, AiProvider[]> = {
    accuracy_optimized: ["openai", "anthropic", "gemini", "groq"],
    speed_optimized: ["groq", "gemini", "openai", "anthropic"],
    cost_optimized: ["groq", "gemini", "openai", "anthropic"],
  };

  const ordered: AiProvider[] = [...(taskSeed ?? [])];
  if (mode === "accuracy_optimized") {
    if (pinned?.primaryProvider) {
      ordered.push(pinned.primaryProvider);
    }
    if (pinned?.backupProvider) {
      ordered.push(pinned.backupProvider);
    }
    if (pinned?.freeProvider) {
      ordered.push(pinned.freeProvider);
    }
  } else {
    if (pinned?.freeProvider) {
      ordered.push(pinned.freeProvider);
    }
    if (pinned?.backupProvider) {
      ordered.push(pinned.backupProvider);
    }
    if (pinned?.primaryProvider) {
      ordered.push(pinned.primaryProvider);
    }
  }
  ordered.push(...byMode[mode]);

  const unique: AiProvider[] = Array.from(new Set(ordered));
  if (mode === "accuracy_optimized") {
    return unique;
  }

  return [
    "groq",
    "gemini",
    ...unique.filter((provider) => provider !== "groq" && provider !== "gemini"),
  ] as AiProvider[];
}

function readMetadataString(metadata: Record<string, unknown> | undefined, key: string) {
  const value = metadata?.[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readMetadataBoolean(metadata: Record<string, unknown> | undefined, key: string) {
  const value = metadata?.[key];
  return typeof value === "boolean" ? value : false;
}

function readMetadataNumber(metadata: Record<string, unknown> | undefined, key: string) {
  const value = metadata?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function inferRoutingComplexity(input: RouteInput): RoutingComplexity | null {
  const complexity = readMetadataString(input.metadata, "complexity");
  if (complexity === "low" || complexity === "medium" || complexity === "high") {
    return complexity;
  }
  return null;
}

function buildTaskAwareProviderSeed(input: RouteInput): AiProvider[] {
  const complexity = inferRoutingComplexity(input);
  const rawMessageLength = readMetadataNumber(input.metadata, "rawMessageLength") ?? 0;
  const intent = (readMetadataString(input.metadata, "intent") ?? "").toLowerCase();
  const nextAction = (readMetadataString(input.metadata, "nextAction") ?? "").toLowerCase();
  const route = (readMetadataString(input.metadata, "route") ?? "").toLowerCase();
  const shouldEscalate = readMetadataBoolean(input.metadata, "shouldEscalate");
  const policyIntent = readMetadataBoolean(input.metadata, "policyIntent");
  const strategicConversation =
    route.includes("/coach") ||
    nextAction === "schedule_meeting" ||
    nextAction === "shortlist_candidate";
  const reasoningRequired =
    strategicConversation ||
    shouldEscalate ||
    policyIntent ||
    readMetadataBoolean(input.metadata, "reasoningRequired") ||
    complexity === "high" ||
    rawMessageLength > 280;

  if (reasoningRequired) {
    return ["anthropic", "openai", "gemini", "groq"];
  }

  const mediumIntent =
    complexity === "medium" ||
    rawMessageLength >= 150 ||
    intent === "sales_inquiry" ||
    intent === "pricing_request" ||
    intent === "customer_support_issue" ||
    intent === "complaint" ||
    intent === "hiring_inquiry" ||
    intent === "product_information";

  if (mediumIntent) {
    return ["gemini", "groq", "openai", "anthropic"];
  }

  return ["groq", "gemini", "openai", "anthropic"];
}

async function callOpenAI(input: RouteInput, model: string, timeoutMs: number): Promise<ProviderResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY not configured.");
  }

  const started = Date.now();
  const response = await fetchWithTimeout(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: "system", content: input.systemPrompt },
        { role: "user", content: input.userPrompt },
      ],
    }),
    },
    timeoutMs,
  );

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`OpenAI failed: ${response.status} ${details}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  };

  const text = payload.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("OpenAI returned empty content.");
  }

  const usage: TokenUsage = {
    promptTokens: payload.usage?.prompt_tokens ?? 0,
    completionTokens: payload.usage?.completion_tokens ?? 0,
    totalTokens: payload.usage?.total_tokens ?? 0,
  };

  return {
    text,
    provider: "openai",
    model,
    usage,
    latencyMs: Date.now() - started,
  };
}

async function callGemini(input: RouteInput, model: string, timeoutMs: number): Promise<ProviderResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY not configured.");
  }

  const started = Date.now();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetchWithTimeout(
    endpoint,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: `${input.systemPrompt}\n\n${input.userPrompt}` }],
        },
      ],
      generationConfig: { temperature: 0.2 },
      }),
    },
    timeoutMs,
  );

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Gemini failed: ${response.status} ${details}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      totalTokenCount?: number;
    };
  };

  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
  if (!text) {
    throw new Error("Gemini returned empty content.");
  }

  const usage: TokenUsage = {
    promptTokens: payload.usageMetadata?.promptTokenCount ?? 0,
    completionTokens: payload.usageMetadata?.candidatesTokenCount ?? 0,
    totalTokens: payload.usageMetadata?.totalTokenCount ?? 0,
  };

  return {
    text,
    provider: "gemini",
    model,
    usage,
    latencyMs: Date.now() - started,
  };
}

async function callGroq(input: RouteInput, model: string, timeoutMs: number): Promise<ProviderResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY not configured.");
  }

  const started = Date.now();
  const response = await fetchWithTimeout(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      messages: [
        { role: "system", content: input.systemPrompt },
        { role: "user", content: input.userPrompt },
      ],
    }),
    },
    timeoutMs,
  );

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Groq failed: ${response.status} ${details}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
  };

  const text = payload.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new Error("Groq returned empty content.");
  }

  const usage: TokenUsage = {
    promptTokens: payload.usage?.prompt_tokens ?? 0,
    completionTokens: payload.usage?.completion_tokens ?? 0,
    totalTokens: payload.usage?.total_tokens ?? 0,
  };

  return {
    text,
    provider: "groq",
    model,
    usage,
    latencyMs: Date.now() - started,
  };
}

async function callAnthropic(input: RouteInput, model: string, timeoutMs: number): Promise<ProviderResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY not configured.");
  }

  const started = Date.now();
  const response = await fetchWithTimeout(
    "https://api.anthropic.com/v1/messages",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: 1024,
      temperature: 0.2,
      system: input.systemPrompt,
      messages: [{ role: "user", content: input.userPrompt }],
    }),
    },
    timeoutMs,
  );

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Anthropic failed: ${response.status} ${details}`);
  }

  const payload = (await response.json()) as {
    content?: Array<{ type?: string; text?: string }>;
    usage?: { input_tokens?: number; output_tokens?: number };
  };

  const text = payload.content?.map((item) => item.text ?? "").join("").trim();
  if (!text) {
    throw new Error("Anthropic returned empty content.");
  }

  const promptTokens = payload.usage?.input_tokens ?? 0;
  const completionTokens = payload.usage?.output_tokens ?? 0;
  const usage: TokenUsage = {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
  };

  return {
    text,
    provider: "anthropic",
    model,
    usage,
    latencyMs: Date.now() - started,
  };
}

async function callProvider(provider: AiProvider, input: RouteInput, model: string, timeoutMs: number) {
  if (provider === "openai") {
    return callOpenAI(input, model, timeoutMs);
  }
  if (provider === "gemini") {
    return callGemini(input, model, timeoutMs);
  }
  if (provider === "groq") {
    return callGroq(input, model, timeoutMs);
  }
  return callAnthropic(input, model, timeoutMs);
}

async function persistUsageLog(input: RouteInput, payload: {
  mode: AiOptimizationMode;
  provider: AiProvider | "none";
  model: string;
  status: "success" | "failed";
  usage: TokenUsage;
  estimatedCostUsd: number;
  latencyMs: number;
  attempts: ProviderAttempt[];
  errorMessage?: string;
}) {
  await supabaseServer.from("ai_usage_logs").insert({
    company_id: input.companyId,
    provider: payload.provider,
    model: payload.model,
    mode: payload.mode,
    status: payload.status,
    prompt_tokens: payload.usage.promptTokens,
    completion_tokens: payload.usage.completionTokens,
    total_tokens: payload.usage.totalTokens,
    estimated_cost_usd: payload.estimatedCostUsd,
    latency_ms: payload.latencyMs,
    attempts: payload.attempts,
    error_message: payload.errorMessage ?? null,
    metadata: input.metadata ?? {},
  });
}

export async function routeAiResponse(input: RouteInput): Promise<RouteOutput> {
  const preference = await getCompanyModelPreference(input.companyId);
  const mode = input.modeOverride ?? preference.mode;
  const modelKey = modeToKey(mode);
  const timeoutMs = resolveProviderTimeoutMs();
  const cooldownMs = resolveProviderCooldownMs();
  const budget = enforcePromptBudget(input, mode);
  const runtimeInput: RouteInput = {
    ...budget.adjustedInput,
    metadata: {
      ...(input.metadata ?? {}),
      promptTokenEstimate: budget.estimatedPromptTokens,
      promptTokenLimit: budget.maxPromptTokens,
      promptTrimmed: budget.trimmed,
    },
  };
  const cacheEnabled = resolveResponseCacheEnabled();
  const cacheKeys = buildCacheKeys(runtimeInput, mode);
  const providerModels = resolveProviderModels();
  const taskAwareSeed = buildTaskAwareProviderSeed(runtimeInput);
  const providers = buildProviderOrder(mode, {
    primaryProvider: preference.primaryProvider,
    backupProvider: preference.backupProvider,
    freeProvider: preference.freeProvider,
  }, taskAwareSeed);
  const runnableProviders = providers.filter(
    (provider) => isProviderConfigured(provider) && !isProviderOnCooldown(provider),
  );
  const attempts: ProviderAttempt[] = [];

  if (cacheEnabled) {
    const cached = getCachedResponse(cacheKeys);
    if (cached && cached.provider !== "none") {
      const cacheAttempt: ProviderAttempt = {
        provider: cached.provider,
        model: "cache-hit",
        stage: "fallback",
        latencyMs: 1,
      };
      const cacheUsage: TokenUsage = {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
      };
      await persistUsageLog(runtimeInput, {
        mode,
        provider: cached.provider,
        model: cached.model,
        status: "success",
        usage: cacheUsage,
        estimatedCostUsd: 0,
        latencyMs: 1,
        attempts: [cacheAttempt],
      });

      return {
        ...cached,
        mode,
        attempts: [cacheAttempt],
        usage: cacheUsage,
        estimatedCostUsd: 0,
        fallbackUsed: true,
      };
    }
  }

  const selectStage = (provider: AiProvider, index: number): ProviderAttempt["stage"] => {
    if (provider === preference.primaryProvider && index === 0) {
      return "primary";
    }
    if (provider === preference.backupProvider) {
      return "backup";
    }
    if (provider === preference.freeProvider) {
      return "free";
    }
    return "fallback";
  };

  if (runnableProviders.length === 0) {
    const cooldownProviders = providers.filter((provider) => isProviderOnCooldown(provider));
    const cooldownHint =
      cooldownProviders.length > 0
        ? ` Providers in cooldown: ${cooldownProviders.join(", ")}.`
        : "";
    attempts.push({
      provider: preference.primaryProvider ?? "openai",
      model: "none",
      stage: "fallback",
      error: `No runnable AI provider available.${cooldownHint}`,
    });
  }

  for (let index = 0; index < runnableProviders.length; index += 1) {
    const provider = runnableProviders[index];
    const stage = selectStage(provider, index);
    const candidates = Array.from(
      new Set((stage === "free" ? providerModels[provider].free : providerModels[provider][modelKey]).filter(Boolean)),
    );

    if (candidates.length === 0) {
      attempts.push({
        provider,
        model: "none",
        stage,
        error: `No candidate models configured for ${provider} (${stage === "free" ? "free" : modelKey}).`,
      });
      continue;
    }

    for (let modelIndex = 0; modelIndex < candidates.length; modelIndex += 1) {
      const model = candidates[modelIndex];
      try {
        const result = await callProvider(provider, runtimeInput, model, timeoutMs);
        const estimatedCostUsd = estimateCostUsd(result.model, result.usage);
        attempts.push({
          provider,
          model,
          stage,
          latencyMs: result.latencyMs,
        });

        const output: RouteOutput = {
          text: result.text,
          provider: result.provider,
          model: result.model,
          mode,
          attempts,
          usage: result.usage,
          estimatedCostUsd,
          fallbackUsed: attempts.length > 1,
        };

        await persistUsageLog(runtimeInput, {
          mode,
          provider: result.provider,
          model: result.model,
          status: "success",
          usage: result.usage,
          estimatedCostUsd,
          latencyMs: result.latencyMs,
          attempts,
        });

        if (cacheEnabled) {
          storeCachedResponse(cacheKeys, output);
        }
        return output;
      } catch (error) {
        attempts.push({
          provider,
          model,
          stage,
          error: error instanceof Error ? error.message : String(error),
        });

        if (shouldCooldownProvider(error)) {
          providerCooldownUntil.set(provider, Date.now() + cooldownMs);
        }

        if (shouldAbortProviderOnError(error)) {
          break;
        }
      }
    }
  }

  const fallbackText =
    "I will continue in resilient mode and guide you with the best available strategy right now.";
  const emptyUsage: TokenUsage = {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
  };

  await persistUsageLog(runtimeInput, {
    mode,
    provider: "none",
    model: "none",
    status: "failed",
    usage: emptyUsage,
    estimatedCostUsd: 0,
    latencyMs: 0,
    attempts,
    errorMessage: attempts.map((item) => item.error).filter(Boolean).join(" | ").slice(0, 2000),
  });

  return {
    text: fallbackText,
    provider: "none",
    model: "none",
    mode,
    attempts,
    usage: emptyUsage,
    estimatedCostUsd: 0,
    fallbackUsed: true,
  };
}
