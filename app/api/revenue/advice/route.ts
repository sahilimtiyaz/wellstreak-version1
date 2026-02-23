import { fail, ok } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest } from "@/lib/security";

type RevenueAdvicePayload = {
  industry?: string;
  monthlyLeakage?: number;
  biggestLossCategory?: string;
};

function fallbackAdvice(industry: string, monthlyLeakage: number, biggestLossCategory: string) {
  return [
    `${industry} operations are leaking approximately INR ${monthlyLeakage.toLocaleString("en-IN")} every month, with the largest impact from ${biggestLossCategory.toLowerCase()}.`,
    "This pattern typically comes from delayed first responses, inconsistent follow-up discipline, and manual decision bottlenecks.",
    "Introduce strict response SLAs, automated follow-up playbooks, and role-scoped AI employees for lead qualification and support triage.",
    "WellStreak AI can deploy a structured AI workforce layer to reduce leakage and improve conversion stability.",
  ].join(" ");
}

function getGroqModel() {
  const configured = (process.env.AI_MODELS_GROQ_FREE ?? "").split(",")[0]?.trim();
  return configured || "llama-3.1-8b-instant";
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  const limiter = checkRateLimit(`revenue:advice:${ip}`, 40, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const payload = (await request.json().catch(() => ({}))) as RevenueAdvicePayload;
  const industry = (payload.industry ?? "").trim();
  const monthlyLeakage = Number(payload.monthlyLeakage ?? 0);
  const biggestLossCategory = (payload.biggestLossCategory ?? "").trim();

  if (!industry || !Number.isFinite(monthlyLeakage) || monthlyLeakage <= 0 || !biggestLossCategory) {
    return fail("industry, monthlyLeakage, and biggestLossCategory are required.", 400);
  }

  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) {
    return ok({
      advice: fallbackAdvice(industry, monthlyLeakage, biggestLossCategory),
      source: "fallback",
    });
  }

  const userPrompt = [
    "You are a senior business operations consultant with 30+ years experience.",
    `Industry: ${industry}`,
    `Monthly Leakage: INR ${Math.round(monthlyLeakage).toLocaleString("en-IN")}`,
    `Main loss source: ${biggestLossCategory}`,
    "",
    "Write a short professional advisory report (max 200 words) explaining:",
    "1) Why this leakage is happening",
    "2) Strategic improvement advice",
    "3) How structured AI employees can fix it",
    "End with invitation to talk to WellStreak AI team.",
  ].join("\n");

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model: getGroqModel(),
        temperature: 0.25,
        max_tokens: 260,
        messages: [
          {
            role: "system",
            content:
              "You are concise, executive, and practical. Keep output under 200 words and avoid buzzwords.",
          },
          {
            role: "user",
            content: userPrompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      return ok({
        advice: fallbackAdvice(industry, monthlyLeakage, biggestLossCategory),
        source: "fallback",
      });
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = json.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return ok({
        advice: fallbackAdvice(industry, monthlyLeakage, biggestLossCategory),
        source: "fallback",
      });
    }

    return ok({
      advice: text,
      source: "groq",
    });
  } catch {
    return ok({
      advice: fallbackAdvice(industry, monthlyLeakage, biggestLossCategory),
      source: "fallback",
    });
  }
}

