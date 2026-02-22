import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type ClientLogPayload = {
  level?: "info" | "warn" | "error";
  area?: string;
  message?: string;
  metadata?: Record<string, unknown>;
};

function safeText(value: string | undefined, fallback: string, maxLength = 280) {
  const trimmed = (value ?? "").trim();
  if (!trimmed) {
    return fallback;
  }
  return trimmed.slice(0, maxLength);
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const forwardedFor = request.headers.get("x-forwarded-for") ?? "unknown";
  const limiter = checkRateLimit(`logs:client:${forwardedFor}`, 120, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded.", 429);
  }

  const body = (await request.json()) as ClientLogPayload;
  const headerCompanyId = request.headers.get("x-company-id");
  const scoped = await resolveCompanyScope(request, {
    requireUser: false,
    allowWidget: true,
  });
  if (headerCompanyId && !scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.ok ? scoped.scope : null;
  const level = body.level ?? "error";
  const area = safeText(body.area, "client");
  const message = safeText(body.message, "Client log");

  await supabaseServer.from("audit_logs").insert({
    company_id: scope?.companyId ?? null,
    user_id: scope?.userId ?? null,
    action: `client_${level}`,
    resource: area,
    details: {
      message,
      ...(body.metadata ?? {}),
    },
  });

  return ok({ logged: true }, 201);
}
