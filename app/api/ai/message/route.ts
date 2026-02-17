import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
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

type OpenAIChatResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

async function callOpenAI(prompt: string) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY not configured.");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: "You are a role-based business AI employee following strict company rules.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI request failed: ${response.status} ${errorText}`);
  }

  const data = (await response.json()) as OpenAIChatResponse;
  return data.choices?.[0]?.message?.content?.trim() ?? "I need more context to respond accurately.";
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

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
    const aiResponse = await callOpenAI(prompt);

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
      subscriptionPlan: normalizedCompany.subscriptionPlan,
      trialEndsAt: normalizedCompany.trialEndsAt,
    });
  } catch (error) {
    return fail("AI processing failed.", 500, String(error));
  }
}
