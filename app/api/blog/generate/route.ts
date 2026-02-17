import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { routeAiResponse } from "@/lib/ai-router";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type BlogGeneratePayload = {
  title: string;
  targetWordCount?: number;
  keywords?: string[];
  audience?: string;
};

function slugify(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 96);
}

async function assertAuthorRole(userId: string | undefined) {
  if (!userId) {
    return false;
  }
  const { data } = await supabaseServer.from("users").select("role").eq("id", userId).maybeSingle();
  return data?.role === "owner" || data?.role === "admin" || data?.role === "super_admin";
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId || !scope.userId) {
    return fail("Missing workspace headers.", 401);
  }

  const allowed = await assertAuthorRole(scope.userId);
  if (!allowed) {
    return fail("Owner/Admin access required.", 403);
  }

  const limiter = checkRateLimit(`blog:generate:${scope.companyId}`, 20, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json()) as BlogGeneratePayload;
  const title = (body.title ?? "").trim();
  if (!title) {
    return fail("title is required.", 400);
  }

  const targetWordCount = Math.min(Math.max(body.targetWordCount ?? 1200, 500), 5000);
  const keywords = (body.keywords ?? ["AI workforce", "business automation", "AI employees", "SaaS automation"])
    .map((keyword) => keyword.trim())
    .filter(Boolean)
    .slice(0, 12);

  const prompt = [
    `Write a ${targetWordCount}-word SEO blog article.`,
    `Title: ${title}`,
    `Audience: ${body.audience ?? "SMB founders and operations leaders"}`,
    `Target keywords: ${keywords.join(", ")}`,
    "Output markdown only.",
    "Rules:",
    "1) Include exactly one H1 title.",
    "2) Include at least three H2 sections and four H3 subsections.",
    "3) Include internal links placeholders like /pricing, /blog, /about.",
    "4) Include a CTA section near the end.",
    "5) Include an FAQ section with at least four Q&A.",
    "6) Include valid JSON-LD FAQ schema inside a fenced ```json block.",
  ].join("\n");

  const result = await routeAiResponse({
    companyId: scope.companyId,
    systemPrompt: "You are a senior SEO content strategist and technical writer for enterprise SaaS.",
    userPrompt: prompt,
    metadata: {
      route: "/api/blog/generate",
      title,
      targetWordCount,
      keywords,
    },
  });

  const slug = slugify(title);

  await supabaseServer.from("generated_reports").insert({
    company_id: scope.companyId,
    report_type: "blog_draft",
    format: "pdf",
    payload: {
      slug,
      title,
      markdown: result.text,
      keywords,
      provider: result.provider,
      model: result.model,
    },
    created_by: scope.userId,
  });

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId,
    action: "blog_draft_generated",
    resource: "generated_reports",
    details: {
      slug,
      title,
      provider: result.provider,
      model: result.model,
    },
  });

  return ok({
    slug,
    title,
    markdown: result.text,
    keywords,
    provider: result.provider,
    model: result.model,
    estimatedCostUsd: result.estimatedCostUsd,
  });
}
