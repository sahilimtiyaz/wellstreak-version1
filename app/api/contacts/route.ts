import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type UpdateContactPayload = {
  id?: string;
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  tags?: string[];
  notes?: string | null;
  leadScore?: number;
  purchaseIntent?: "unknown" | "low" | "medium" | "high";
};

function sanitizeTags(tags: unknown) {
  if (!Array.isArray(tags)) {
    return [];
  }
  return Array.from(
    new Set(
      tags
        .map((tag) => (typeof tag === "string" ? tag.trim().toLowerCase() : ""))
        .filter(Boolean)
        .slice(0, 20),
    ),
  );
}

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`contacts:list:${scope.companyId}`, 240, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const url = new URL(request.url);
  const search = (url.searchParams.get("search") ?? "").trim().toLowerCase();
  const purchaseIntent = (url.searchParams.get("intent") ?? "").trim().toLowerCase();
  const tag = (url.searchParams.get("tag") ?? "").trim().toLowerCase();

  let query = supabaseServer
    .from("crm_contacts")
    .select("id,name,phone,email,channel_origin,tags,lead_score,purchase_intent,first_seen,last_seen,notes,created_at,updated_at")
    .eq("company_id", scope.companyId)
    .order("last_seen", { ascending: false })
    .limit(1000);

  if (purchaseIntent) {
    query = query.eq("purchase_intent", purchaseIntent);
  }
  if (tag) {
    query = query.contains("tags", [tag]);
  }

  const { data, error } = await query;
  if (error) {
    return fail("Failed to fetch contacts.", 500, error.message);
  }

  const normalized = (data ?? [])
    .map((row) => ({
      id: row.id,
      name: row.name ?? "Unknown Contact",
      phone: row.phone,
      email: row.email,
      channelOrigin: row.channel_origin,
      tags: Array.isArray(row.tags) ? row.tags : [],
      leadScore: Number(row.lead_score ?? 0),
      purchaseIntent: row.purchase_intent ?? "unknown",
      notes: row.notes ?? "",
      firstSeen: row.first_seen,
      lastSeen: row.last_seen,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))
    .filter((row) => {
      if (!search) {
        return true;
      }
      const haystack = `${row.name} ${row.phone ?? ""} ${row.email ?? ""} ${row.notes ?? ""} ${(row.tags ?? []).join(" ")}`.toLowerCase();
      return haystack.includes(search);
    });

  return ok(normalized);
}

export async function PATCH(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`contacts:update:${scope.companyId}`, 200, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json().catch(() => ({}))) as UpdateContactPayload;
  const id = body.id?.trim();
  if (!id) {
    return fail("id is required.", 400);
  }

  const updatePayload: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (Object.prototype.hasOwnProperty.call(body, "name")) {
    updatePayload.name = typeof body.name === "string" ? body.name.trim().slice(0, 160) : null;
  }
  if (Object.prototype.hasOwnProperty.call(body, "phone")) {
    updatePayload.phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 64) : null;
  }
  if (Object.prototype.hasOwnProperty.call(body, "email")) {
    updatePayload.email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 160) : null;
  }
  if (Object.prototype.hasOwnProperty.call(body, "tags")) {
    updatePayload.tags = sanitizeTags(body.tags);
  }
  if (Object.prototype.hasOwnProperty.call(body, "notes")) {
    updatePayload.notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 4000) : null;
  }
  if (typeof body.leadScore === "number") {
    updatePayload.lead_score = Math.min(100, Math.max(0, Math.round(body.leadScore)));
  }
  if (body.purchaseIntent && ["unknown", "low", "medium", "high"].includes(body.purchaseIntent)) {
    updatePayload.purchase_intent = body.purchaseIntent;
  }

  const { data, error } = await supabaseServer
    .from("crm_contacts")
    .update(updatePayload)
    .eq("company_id", scope.companyId)
    .eq("id", id)
    .select("id,name,phone,email,tags,lead_score,purchase_intent,notes,updated_at")
    .maybeSingle();

  if (error) {
    return fail("Failed to update contact.", 500, error.message);
  }
  if (!data) {
    return fail("Contact not found.", 404);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "contact_updated",
    resource: "crm_contacts",
    details: {
      contactId: id,
      fields: Object.keys(updatePayload),
    },
  });

  return ok({
    id: data.id,
    name: data.name,
    phone: data.phone,
    email: data.email,
    tags: Array.isArray(data.tags) ? data.tags : [],
    leadScore: Number(data.lead_score ?? 0),
    purchaseIntent: data.purchase_intent ?? "unknown",
    notes: data.notes ?? "",
    updatedAt: data.updated_at,
  });
}

