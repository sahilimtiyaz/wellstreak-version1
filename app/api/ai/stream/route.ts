import { fail, readCompanyScopedHeaders } from "@/lib/api";
import { buildStructuredPrompt } from "@/lib/ai";
import { normalizeCompanyRecord } from "@/lib/company-profile";
import { checkRateLimit, isSameOriginRequest } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";
import type { EmployeeRole, IntegrationPlatform } from "@/lib/types";

type StreamPayload = {
  platform: IntegrationPlatform;
  employeeRole: EmployeeRole;
  customerIdentifier: string;
  message: string;
};

type OpenAIStreamChunk = {
  choices?: Array<{
    delta?: {
      content?: string;
    };
    finish_reason?: string | null;
  }>;
};

async function resolveRoleContext(params: {
  companyId: string;
  employeeRole: EmployeeRole;
  platform: IntegrationPlatform;
  message: string;
}) {
  const companyResult = await supabaseServer
    .from("companies")
    .select("*")
    .eq("id", params.companyId)
    .single();
  if (companyResult.error || !companyResult.data) {
    throw new Error("Company not found.");
  }

  const normalizedCompany = normalizeCompanyRecord(companyResult.data as Record<string, unknown>);
  if (!normalizedCompany) {
    throw new Error("Invalid company profile.");
  }

  const agentResult = await supabaseServer
    .from("ai_agents")
    .select("id, role_key, tone, system_prompt")
    .eq("company_id", params.companyId)
    .eq("role_key", params.employeeRole)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (agentResult.data) {
    const trainingResult = await supabaseServer
      .from("agent_training_profiles")
      .select("company_knowledge, faqs, instruction")
      .eq("company_id", params.companyId)
      .eq("agent_id", agentResult.data.id)
      .maybeSingle();

    const trainingBlocks: Array<{ knowledge_type: string; content: string }> = [];
    const knowledge = (trainingResult.data?.company_knowledge ?? {}) as Record<string, unknown>;
    Object.entries(knowledge).forEach(([key, value]) => {
      if (typeof value === "string" && value.trim()) {
        trainingBlocks.push({ knowledge_type: key, content: value.trim() });
      }
    });

    const faqList = Array.isArray(trainingResult.data?.faqs) ? trainingResult.data?.faqs : [];
    faqList.forEach((faq) => {
      if (faq && typeof faq === "object") {
        const question = typeof (faq as Record<string, unknown>).question === "string" ? (faq as Record<string, unknown>).question : "";
        const answer = typeof (faq as Record<string, unknown>).answer === "string" ? (faq as Record<string, unknown>).answer : "";
        if (question && answer) {
          trainingBlocks.push({
            knowledge_type: "faq",
            content: `Q: ${question} | A: ${answer}`,
          });
        }
      }
    });

    const prompt = buildStructuredPrompt({
      role: params.employeeRole,
      platform: params.platform,
      companyName: normalizedCompany.companyName,
      tone: agentResult.data.tone || "professional",
      training: trainingBlocks,
      userMessage: params.message,
    });

    return {
      agentId: agentResult.data.id as string,
      prompt: `${agentResult.data.system_prompt}\n\n${prompt}`,
    };
  }

  const employeeResult = await supabaseServer
    .from("employees")
    .select("id, tone")
    .eq("company_id", params.companyId)
    .eq("role", params.employeeRole)
    .eq("is_active", true)
    .limit(1)
    .maybeSingle();

  if (!employeeResult.data) {
    throw new Error(`No active employee or AI agent found for role ${params.employeeRole}.`);
  }

  const trainingResult = await supabaseServer
    .from("employee_training")
    .select("knowledge_type, content")
    .eq("employee_id", employeeResult.data.id);

  const prompt = buildStructuredPrompt({
    role: params.employeeRole,
    platform: params.platform,
    companyName: normalizedCompany.companyName,
    tone: employeeResult.data.tone || "professional",
    training: trainingResult.data ?? [],
    userMessage: params.message,
  });

  return {
    agentId: employeeResult.data.id as string,
    prompt,
  };
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const body = (await request.json()) as StreamPayload;
  if (!body.platform || !body.employeeRole || !body.customerIdentifier || !body.message) {
    return fail("platform, employeeRole, customerIdentifier, and message are required.", 400);
  }

  const limiter = checkRateLimit(`ai:stream:${scope.companyId}:${body.customerIdentifier}`, 90, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return fail("OPENAI_API_KEY is not configured.", 500);
  }

  let roleContext: { agentId: string; prompt: string };
  try {
    roleContext = await resolveRoleContext({
      companyId: scope.companyId,
      employeeRole: body.employeeRole,
      platform: body.platform,
      message: body.message,
    });
  } catch (error) {
    return fail("Failed to resolve AI context.", 500, String(error));
  }

  const openAiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.2,
      stream: true,
      messages: [
        {
          role: "system",
          content: "You are a structured role-based AI employee and must stay aligned to company rules.",
        },
        {
          role: "user",
          content: roleContext.prompt,
        },
      ],
    }),
  });

  if (!openAiResponse.ok || !openAiResponse.body) {
    const details = await openAiResponse.text().catch(() => "");
    return fail("OpenAI streaming request failed.", 500, details);
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const reader = openAiResponse.body.getReader();
  let rawBuffer = "";
  let finalText = "";

  const stream = new ReadableStream({
    async start(controller) {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }
          rawBuffer += decoder.decode(value, { stream: true });
          const parts = rawBuffer.split("\n");
          rawBuffer = parts.pop() ?? "";

          for (const part of parts) {
            const line = part.trim();
            if (!line.startsWith("data:")) {
              continue;
            }
            const payload = line.replace(/^data:\s*/, "");
            if (!payload || payload === "[DONE]") {
              continue;
            }

            try {
              const json = JSON.parse(payload) as OpenAIStreamChunk;
              const delta = json.choices?.[0]?.delta?.content ?? "";
              if (delta) {
                finalText += delta;
                controller.enqueue(encoder.encode(delta));
              }
            } catch {
              // ignore parse fragments
            }
          }
        }

        await supabaseServer.from("conversations").insert([
          {
            company_id: scope.companyId,
            employee_id: roleContext.agentId,
            platform: body.platform,
            customer_identifier: body.customerIdentifier,
            message: body.message,
            sender: "user",
          },
          {
            company_id: scope.companyId,
            employee_id: roleContext.agentId,
            platform: body.platform,
            customer_identifier: body.customerIdentifier,
            message: finalText || "I need more context to respond accurately.",
            sender: "ai",
          },
        ]);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
