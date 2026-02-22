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
  accuracy: string;
  speed: string;
  cost: string;
  free: string;
};

const PROVIDER_MODELS: Record<AiProvider, ModelMap> = {
  openai: {
    accuracy: "gpt-4o",
    speed: "gpt-4o-mini",
    cost: "gpt-4o-mini",
    free: "gpt-4o-mini",
  },
  gemini: {
    accuracy: "gemini-1.5-pro",
    speed: "gemini-1.5-flash",
    cost: "gemini-1.5-flash",
    free: "gemini-1.5-flash",
  },
  groq: {
    accuracy: "llama-3.1-70b-versatile",
    speed: "llama-3.1-8b-instant",
    cost: "llama-3.1-8b-instant",
    free: "llama-3.1-8b-instant",
  },
  anthropic: {
    accuracy: "claude-3-5-sonnet-latest",
    speed: "claude-3-5-haiku-latest",
    cost: "claude-3-5-haiku-latest",
    free: "claude-3-5-haiku-latest",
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

function isProviderConfigured(provider: AiProvider) {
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
    primaryProvider: (data?.primary_provider as AiProvider | null) ?? null,
    backupProvider: (data?.backup_provider as AiProvider | null) ?? null,
    freeProvider: (data?.free_provider as AiProvider | null) ?? null,
  };
}

function buildProviderOrder(mode: AiOptimizationMode, pinned?: {
  primaryProvider: AiProvider | null;
  backupProvider: AiProvider | null;
  freeProvider: AiProvider | null;
}) {
  const byMode: Record<AiOptimizationMode, AiProvider[]> = {
    accuracy_optimized: ["openai", "anthropic", "gemini", "groq"],
    speed_optimized: ["groq", "openai", "gemini", "anthropic"],
    cost_optimized: ["gemini", "groq", "openai", "anthropic"],
  };

  const ordered: AiProvider[] = [];
  if (pinned?.primaryProvider) {
    ordered.push(pinned.primaryProvider);
  }
  if (pinned?.backupProvider) {
    ordered.push(pinned.backupProvider);
  }
  if (pinned?.freeProvider) {
    ordered.push(pinned.freeProvider);
  }
  ordered.push(...byMode[mode]);

  return Array.from(new Set(ordered));
}

async function callOpenAI(input: RouteInput, model: string): Promise<ProviderResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY not configured.");
  }

  const started = Date.now();
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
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
  });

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

async function callGemini(input: RouteInput, model: string): Promise<ProviderResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY not configured.");
  }

  const started = Date.now();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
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
  });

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

async function callGroq(input: RouteInput, model: string): Promise<ProviderResult> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY not configured.");
  }

  const started = Date.now();
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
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
  });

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

async function callAnthropic(input: RouteInput, model: string): Promise<ProviderResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY not configured.");
  }

  const started = Date.now();
  const response = await fetch("https://api.anthropic.com/v1/messages", {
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
  });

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

async function callProvider(provider: AiProvider, input: RouteInput, model: string) {
  if (provider === "openai") {
    return callOpenAI(input, model);
  }
  if (provider === "gemini") {
    return callGemini(input, model);
  }
  if (provider === "groq") {
    return callGroq(input, model);
  }
  return callAnthropic(input, model);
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
  const providers = buildProviderOrder(mode, {
    primaryProvider: preference.primaryProvider,
    backupProvider: preference.backupProvider,
    freeProvider: preference.freeProvider,
  });
  const runnableProviders = providers.filter((provider) => isProviderConfigured(provider));
  const attempts: ProviderAttempt[] = [];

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
    attempts.push({
      provider: preference.primaryProvider ?? "openai",
      model: "none",
      stage: "fallback",
      error: "No AI provider API key configured in runtime environment.",
    });
  }

  for (let index = 0; index < runnableProviders.length; index += 1) {
    const provider = runnableProviders[index];
    const stage = selectStage(provider, index);
    const model = stage === "free" ? PROVIDER_MODELS[provider].free : PROVIDER_MODELS[provider][modelKey];

    try {
      const result = await callProvider(provider, input, model);
      const estimatedCostUsd = estimateCostUsd(result.model, result.usage);
      attempts.push({
        provider,
        model,
        stage,
        latencyMs: result.latencyMs,
      });

      await persistUsageLog(input, {
        mode,
        provider: result.provider,
        model: result.model,
        status: "success",
        usage: result.usage,
        estimatedCostUsd,
        latencyMs: result.latencyMs,
        attempts,
      });

      return {
        text: result.text,
        provider: result.provider,
        model: result.model,
        mode,
        attempts,
        usage: result.usage,
        estimatedCostUsd,
        fallbackUsed: attempts.length > 1,
      };
    } catch (error) {
      attempts.push({
        provider,
        model,
        stage,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  const fallbackText =
    "I will continue in resilient mode and guide you with the best available strategy right now.";
  const emptyUsage: TokenUsage = {
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
  };

  await persistUsageLog(input, {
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
