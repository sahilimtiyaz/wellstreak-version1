import { fail, ok, resolveCompanyScope } from "@/lib/api";
import type { AiOptimizationMode, AiProvider } from "@/lib/ai-router";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type ModelPreferencePayload = {
  mode: AiOptimizationMode;
  primaryProvider?: AiProvider;
  backupProvider?: AiProvider;
  freeProvider?: AiProvider;
};

function isAllowedProvider(value: unknown): value is AiProvider {
  return value === "openai" || value === "gemini" || value === "groq" || value === "anthropic";
}

function isAllowedMode(value: unknown): value is AiOptimizationMode {
  return value === "cost_optimized" || value === "speed_optimized" || value === "accuracy_optimized";
}

async function assertAdminRole(userId: string) {
  const { data } = await supabaseServer.from("users").select("role").eq("id", userId).maybeSingle();
  return data?.role === "owner" || data?.role === "admin" || data?.role === "super_admin";
}

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  const userId = scope.userId ?? "";

  const limiter = checkRateLimit(`settings:ai-model:get:${scope.companyId}`, 100, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const allowed = await assertAdminRole(userId);
  if (!allowed) {
    return fail("Admin access required.", 403);
  }

  const { data, error } = await supabaseServer
    .from("ai_model_preferences")
    .select("mode, primary_provider, backup_provider, free_provider, updated_at")
    .eq("company_id", scope.companyId)
    .maybeSingle();

  if (error) {
    return fail("Failed to load AI model preferences.", 500, error.message);
  }

  return ok({
    mode: (data?.mode as AiOptimizationMode | null) ?? "speed_optimized",
    primaryProvider: (data?.primary_provider as AiProvider | null) ?? "openai",
    backupProvider: (data?.backup_provider as AiProvider | null) ?? "anthropic",
    freeProvider: (data?.free_provider as AiProvider | null) ?? "groq",
    updatedAt: data?.updated_at ?? null,
  });
}

export async function PUT(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  const userId = scope.userId ?? "";

  const limiter = checkRateLimit(`settings:ai-model:update:${scope.companyId}`, 30, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const allowed = await assertAdminRole(userId);
  if (!allowed) {
    return fail("Admin access required.", 403);
  }

  const body = (await request.json()) as ModelPreferencePayload;
  if (!isAllowedMode(body.mode)) {
    return fail("Invalid optimization mode.", 400);
  }
  if (body.primaryProvider && !isAllowedProvider(body.primaryProvider)) {
    return fail("Invalid primary provider.", 400);
  }
  if (body.backupProvider && !isAllowedProvider(body.backupProvider)) {
    return fail("Invalid backup provider.", 400);
  }
  if (body.freeProvider && !isAllowedProvider(body.freeProvider)) {
    return fail("Invalid free provider.", 400);
  }

  const { error } = await supabaseServer.from("ai_model_preferences").upsert(
    {
      company_id: scope.companyId,
      mode: body.mode,
      primary_provider: body.primaryProvider ?? "openai",
      backup_provider: body.backupProvider ?? "anthropic",
      free_provider: body.freeProvider ?? "groq",
      updated_by: userId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "company_id" },
  );

  if (error) {
    return fail("Failed to update AI model preferences.", 500, error.message);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: userId || null,
    action: "ai_model_preferences_updated",
    resource: "ai_model_preferences",
    details: {
      mode: body.mode,
      primaryProvider: body.primaryProvider ?? "openai",
      backupProvider: body.backupProvider ?? "anthropic",
      freeProvider: body.freeProvider ?? "groq",
    },
  });

  return ok({ updated: true });
}
