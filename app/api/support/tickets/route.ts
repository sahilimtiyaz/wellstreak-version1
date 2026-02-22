import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type SupportTicketPayload = {
  name: string;
  email: string;
  subject: string;
  message: string;
  category?: "general" | "billing" | "technical" | "onboarding" | "integration";
  companyId?: string;
};

function normalizeText(value: string | undefined, maxLength: number) {
  return (value ?? "").trim().slice(0, maxLength);
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const headerCompanyId = request.headers.get("x-company-id");
  const scoped = await resolveCompanyScope(request, {
    requireUser: false,
    allowWidget: true,
  });
  if (headerCompanyId && !scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.ok ? scoped.scope : null;
  const body = (await request.json()) as SupportTicketPayload;

  const name = normalizeText(body.name, 120);
  const email = normalizeText(body.email, 180).toLowerCase();
  const subject = normalizeText(body.subject, 220);
  const message = normalizeText(body.message, 6000);
  const category = body.category ?? "general";
  const companyId = scope?.companyId ?? null;

  if (!name || !email || !subject || !message) {
    return fail("name, email, subject, and message are required.", 400);
  }

  const limiter = checkRateLimit(`support:ticket:${email}`, 8, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const { data, error } = await supabaseServer
    .from("support_tickets")
    .insert({
      company_id: companyId,
      name,
      email,
      subject,
      message,
      category,
      status: "open",
      metadata: {},
    })
    .select("id, status, created_at")
    .single();

  if (error || !data) {
    return fail("Failed to create support ticket.", 500, error?.message);
  }

  await logAuditEvent({
    companyId,
    userId: scope?.userId ?? null,
    action: "support_ticket_created",
    resource: "support_tickets",
    details: {
      ticketId: data.id,
      category,
    },
  });

  return ok(
    {
      id: data.id,
      status: data.status,
      createdAt: data.created_at,
    },
    201,
  );
}

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const { data, error } = await supabaseServer
    .from("support_tickets")
    .select("id, subject, category, status, created_at")
    .eq("company_id", scope.companyId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return fail("Failed to fetch support tickets.", 500, error.message);
  }

  return ok(data ?? []);
}
