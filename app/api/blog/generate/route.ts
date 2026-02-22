import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { routeAiResponse } from "@/lib/ai-router";
import {
  BLOG_CLUSTER_GROUPS,
  type BlogClusterGroup,
  type BlogKeywordLevel,
  getProgrammaticTopicQueue,
} from "@/lib/blog";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type BlogGeneratePayload = {
  mode?: "single" | "programmatic";
  title?: string;
  targetWordCount?: number;
  keywords?: string[];
  audience?: string;
  count?: number;
  clusterGroup?: BlogClusterGroup;
  keywordLevel?: BlogKeywordLevel;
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

  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;
  const userId = scope.userId ?? null;

  const allowed = await assertAuthorRole(scope.userId);
  if (!allowed) {
    return fail("Owner/Admin access required.", 403);
  }

  const limiter = checkRateLimit(`blog:generate:${scope.companyId}`, 20, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json()) as BlogGeneratePayload;
  const mode = body.mode === "programmatic" ? "programmatic" : "single";

  if (mode === "programmatic") {
    const count = Math.min(Math.max(body.count ?? 100, 1), 1200);
    const clusterGroup = BLOG_CLUSTER_GROUPS.includes((body.clusterGroup ?? "") as BlogClusterGroup)
      ? (body.clusterGroup as BlogClusterGroup)
      : undefined;
    const keywordLevel =
      body.keywordLevel === "core" || body.keywordLevel === "mid_tail" || body.keywordLevel === "long_tail"
        ? body.keywordLevel
        : undefined;

    const queue = getProgrammaticTopicQueue({
      count,
      clusterGroup,
      keywordLevel,
    });

    let persisted = 0;
    let persistenceError: string | null = null;
    try {
      const { error } = await supabaseServer.from("blog_posts").upsert(
        queue.map((item) => ({
          title: item.title,
          slug: item.slug,
          category: item.category,
          primary_keyword: item.primaryKeyword,
          secondary_keywords: item.secondaryKeywords,
          word_count: item.wordCount,
          seo_score: item.seoScore,
          publish_status: item.publishStatus,
          cluster_group: item.clusterGroup,
        })),
        { onConflict: "slug" },
      );
      if (error) {
        persistenceError = error.message;
      } else {
        persisted = queue.length;
      }
    } catch (error) {
      persistenceError = String(error);
    }

    await logAuditEvent({
      companyId: scope.companyId,
      userId,
      action: "blog_programmatic_queue_generated",
      resource: "blog_posts",
      details: {
        count: queue.length,
        clusterGroup: clusterGroup ?? null,
        keywordLevel: keywordLevel ?? null,
        persisted,
        persistenceError,
      },
    });

    return ok({
      mode,
      totalTopics: queue.length,
      persisted,
      persistenceError,
      topics: queue,
    });
  }

  const title = (body.title ?? "").trim();
  if (!title) {
    return fail("title is required for single mode.", 400);
  }

  const targetWordCount = Math.min(Math.max(body.targetWordCount ?? 1800, 1200), 5200);
  const keywords = (
    body.keywords ?? [
      "AI employee",
      "AI workforce platform",
      "AI automation software",
      "digital workforce",
      "business automation",
    ]
  )
    .map((keyword) => keyword.trim())
    .filter(Boolean)
    .slice(0, 14);

  const prompt = [
    `Write a ${targetWordCount}-word SEO blog article.`,
    `Title: ${title}`,
    `Audience: ${body.audience ?? "SMB founders and operations leaders"}`,
    `Primary keyword: ${keywords[0] ?? "AI workforce"}`,
    `Secondary keywords: ${keywords.slice(1).join(", ")}`,
    "Output markdown only.",
    "Rules:",
    "1) Exactly one H1 heading.",
    "2) Minimum four H2 sections and six H3 subsections.",
    "3) Include one markdown comparison table.",
    "4) Include one ROI section with formulas and numeric example.",
    "5) Include FAQ section with at least four Q&A.",
    "6) Include internal links to /hire-ai-employee, /ai-sales-employee, /ai-hr-automation, /ai-support-automation, /pricing, /demo.",
    "7) End with conversion CTA: Hire Your AI Employee Today and Start 7-Day Free Trial.",
    "8) Keep tone professional, data-backed, and conversion-oriented.",
  ].join("\n");

  const result = await routeAiResponse({
    companyId: scope.companyId,
    systemPrompt:
      "You are a senior SEO strategist writing long-form, high-authority SaaS content focused on AI workforce and business automation outcomes.",
    userPrompt: prompt,
    metadata: {
      route: "/api/blog/generate",
      mode,
      title,
      targetWordCount,
      keywords,
    },
  });

  const slug = slugify(title);
  const metaTitle = title.length > 60 ? `${title.slice(0, 57)}...` : title;
  const metaDescription = `Strategic guide on ${keywords[0] ?? "AI workforce"} with ROI models, implementation steps, and conversion playbooks for modern businesses.`;

  await supabaseServer.from("generated_reports").insert({
    company_id: scope.companyId,
    report_type: "blog_draft",
    format: "pdf",
    payload: {
      slug,
      title,
      metaTitle,
      metaDescription,
      markdown: result.text,
      keywords,
      provider: result.provider,
      model: result.model,
      internalLinks: ["/hire-ai-employee", "/ai-sales-employee", "/ai-hr-automation", "/ai-support-automation", "/pricing", "/demo"],
    },
    created_by: userId,
  });

  await logAuditEvent({
    companyId: scope.companyId,
    userId,
    action: "blog_draft_generated",
    resource: "generated_reports",
    details: {
      slug,
      title,
      mode,
      provider: result.provider,
      model: result.model,
    },
  });

  return ok({
    mode,
    slug,
    title,
    metaTitle,
    metaDescription,
    markdown: result.text,
    keywords,
    provider: result.provider,
    model: result.model,
    estimatedCostUsd: result.estimatedCostUsd,
  });
}
