import { fail, ok, resolveCompanyScope } from "@/lib/api";
import crypto from "node:crypto";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type KnowledgePayload = {
  sourceType: "pdf" | "url" | "text";
  title?: string;
  content?: string;
  url?: string;
  fileName?: string;
  fileBase64?: string;
};

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

function extractPdfText(base64: string) {
  const raw = Buffer.from(base64, "base64").toString("latin1");
  const streamMatches = raw.match(/\(([^)]+)\)/g) ?? [];
  const joined = streamMatches
    .map((entry) => entry.slice(1, -1))
    .join(" ")
    .replace(/\\[nrt]/g, " ")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")");
  return joined.replace(/\s+/g, " ").trim();
}

function cleanHtml(html: string) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeKnowledgeUrl(input: string) {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error("URL cannot be empty.");
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error("Invalid URL format.");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only http and https URLs are supported.");
  }

  return parsed.toString();
}

function hashText(text: string) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

function toLiteEmbedding(text: string, dimensions = 24) {
  const normalized = text.toLowerCase().replace(/\s+/g, " ").trim();
  if (!normalized) {
    return Array.from({ length: dimensions }, () => 0);
  }
  const vector = Array.from({ length: dimensions }, () => 0);
  normalized
    .split(/\s+/)
    .filter((token) => token.length > 0)
    .forEach((token) => {
      const digest = crypto.createHash("sha256").update(token).digest();
      const index = digest[0] % dimensions;
      const sign = digest[1] % 2 === 0 ? 1 : -1;
      vector[index] += sign * (1 + (token.length % 4) * 0.2);
    });
  const magnitude = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0));
  if (magnitude === 0) {
    return vector;
  }
  return vector.map((value) => Number((value / magnitude).toFixed(6)));
}

export async function POST(request: Request, context: RouteContext) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`agents:knowledge:${scope.companyId}`, 45, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const { id } = await context.params;
  const body = (await request.json()) as KnowledgePayload;

  if (!id || !body.sourceType) {
    return fail("Agent id and sourceType are required.", 400);
  }

  let sourceRef: string | null = null;
  let text = "";
  let title = (body.title || "").trim();

  if (body.sourceType === "pdf") {
    if (!body.fileBase64) {
      return fail("fileBase64 is required for PDF uploads.", 400);
    }
    sourceRef = body.fileName ?? "uploaded.pdf";
    title = title || sourceRef;
    text = extractPdfText(body.fileBase64);
  } else if (body.sourceType === "url") {
    if (!body.url) {
      return fail("url is required for URL scraping.", 400);
    }
    let normalizedUrl = "";
    try {
      normalizedUrl = normalizeKnowledgeUrl(body.url);
    } catch (error) {
      return fail(error instanceof Error ? error.message : "Invalid URL.", 400);
    }

    sourceRef = normalizedUrl;
    title = title || normalizedUrl;
    try {
      const controller = new AbortController();
      const timeoutHandle = setTimeout(() => controller.abort(), 15_000);
      const response = await fetch(normalizedUrl, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "user-agent":
            "Mozilla/5.0 (compatible; WellStreakAIKnowledgeBot/1.0; +https://wellstreakai.com)",
          accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
          "accept-language": "en-US,en;q=0.9",
        },
      }).finally(() => {
        clearTimeout(timeoutHandle);
      });
      if (!response.ok) {
        return fail(`Unable to fetch URL content (HTTP ${response.status}).`, 400);
      }

      const contentType = response.headers.get("content-type")?.toLowerCase() ?? "";
      if (!contentType.includes("text/html") && !contentType.includes("text/plain")) {
        return fail("URL must point to an HTML or text page.", 400);
      }

      const html = await response.text();
      text = cleanHtml(html).slice(0, 24_000);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      return fail("Failed to scrape URL.", 400, detail);
    }
  } else if (body.sourceType === "text") {
    text = (body.content ?? "").trim();
    title = title || "Manual text input";
  }

  if (!text) {
    return fail("No extractable content found.", 400);
  }

  const embeddingSource = text.slice(0, 8000);
  const embeddingHash = hashText(`${body.sourceType}|${title}|${embeddingSource}`);
  const embeddingVector = toLiteEmbedding(embeddingSource);

  const { error: insertError } = await supabaseServer.from("knowledge_assets").insert({
    company_id: scope.companyId,
    agent_id: id,
    source_type: body.sourceType,
    source_ref: sourceRef,
    title,
    content: text,
    metadata: {
      uploadedBy: scope.userId ?? null,
      sourceType: body.sourceType,
      embeddingHash,
      embeddingVector,
      embeddingDimensions: embeddingVector.length,
    },
  });

  if (insertError) {
    return fail("Failed to store knowledge asset.", 500, insertError.message);
  }

  const { data: profile } = await supabaseServer
    .from("agent_training_profiles")
    .select("uploaded_knowledge")
    .eq("company_id", scope.companyId)
    .eq("agent_id", id)
    .maybeSingle();

  const existingList = Array.isArray(profile?.uploaded_knowledge) ? profile.uploaded_knowledge : [];
  const newList = [
    {
      sourceType: body.sourceType,
      title,
      sourceRef,
      embeddingHash,
      storedAt: new Date().toISOString(),
    },
    ...existingList,
  ].slice(0, 200);

  await supabaseServer.from("agent_training_profiles").upsert(
    {
      company_id: scope.companyId,
      agent_id: id,
      uploaded_knowledge: newList,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "agent_id" },
  );

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "knowledge_uploaded",
    resource: "knowledge_assets",
    details: {
      agentId: id,
      sourceType: body.sourceType,
      title,
      sourceRef,
    },
  });

  return ok({
    sourceType: body.sourceType,
    title,
    sourceRef,
    length: text.length,
  });
}
