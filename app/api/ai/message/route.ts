import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { routeAiResponse } from "@/lib/ai-router";
import { buildStructuredPrompt } from "@/lib/ai";
import { normalizeCompanyRecord } from "@/lib/company-profile";
import { checkRateLimit, isSameOriginRequest } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { EmployeeRole, IntegrationPlatform } from "@/lib/types";

type AIMessagePayload = {
  platform: IntegrationPlatform;
  employeeRole: EmployeeRole;
  customerIdentifier: string;
  message: string;
};

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, {
    requireUser: false,
    allowWidget: true,
    requireActiveSubscription: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const body = (await request.json()) as AIMessagePayload;
  if (!body.platform || !body.employeeRole || !body.customerIdentifier || !body.message) {
    return fail("platform, employeeRole, customerIdentifier, and message are required.", 400);
  }

  const limiter = checkRateLimit(`ai:message:${scope.companyId}:${body.customerIdentifier}`, 90, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const { data: company, error: companyError } = await supabaseServer
    .from("companies")
    .select("*")
    .eq("id", scope.companyId)
    .single();

  if (companyError || !company) {
    return fail("Company not found.", 404, companyError?.message);
  }

  const normalizedCompany = normalizeCompanyRecord(company as Record<string, unknown>);
  if (!normalizedCompany) {
    return fail("Company not found.", 404, "Invalid company schema.");
  }

  const { data: employee, error: employeeError } = await supabaseServer
    .from("employees")
    .select("id, role, tone, is_active")
    .eq("company_id", scope.companyId)
    .eq("role", body.employeeRole)
    .eq("is_active", true)
    .single();

  if (employeeError || !employee) {
    return fail("No active AI employee found for requested role.", 404, employeeError?.message);
  }

  const { data: training, error: trainingError } = await supabaseServer
    .from("employee_training")
    .select("knowledge_type, content")
    .eq("employee_id", employee.id);

  if (trainingError) {
    return fail("Failed to fetch training data.", 500, trainingError.message);
  }

  const prompt = buildStructuredPrompt({
    role: body.employeeRole,
    platform: body.platform,
    companyName: normalizedCompany.companyName,
    tone: employee.tone,
    training: training ?? [],
    userMessage: body.message,
  });

  try {
    const aiResult = await routeAiResponse({
      companyId: scope.companyId,
      systemPrompt:
        "You are a high-performance role-based AI employee. Sound natural and human while obeying strict company knowledge, policy, and escalation rules.",
      userPrompt: prompt,
      metadata: {
        route: "/api/ai/message",
        role: body.employeeRole,
        platform: body.platform,
      },
    });
    const aiResponse = aiResult.text;

    await supabaseServer.from("conversations").insert([
      {
        company_id: scope.companyId,
        employee_id: employee.id,
        platform: body.platform,
        customer_identifier: body.customerIdentifier,
        message: body.message,
        sender: "user",
      },
      {
        company_id: scope.companyId,
        employee_id: employee.id,
        platform: body.platform,
        customer_identifier: body.customerIdentifier,
        message: aiResponse,
        sender: "ai",
      },
    ]);

    return ok({
      employeeId: employee.id,
      role: employee.role,
      response: aiResponse,
      provider: aiResult.provider,
      model: aiResult.model,
      optimizationMode: aiResult.mode,
      fallbackUsed: aiResult.fallbackUsed,
      estimatedCostUsd: aiResult.estimatedCostUsd,
      subscriptionPlan: normalizedCompany.subscriptionPlan,
      trialEndsAt: normalizedCompany.trialEndsAt,
    });
  } catch (error) {
    return fail("AI processing failed.", 500, String(error));
  }
}
