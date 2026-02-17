import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit, isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type TeamInvitePayload = {
  email: string;
  role: "owner" | "admin" | "member";
};

type TeamRevokePayload = {
  email: string;
};

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const { data, error } = await supabaseServer
    .from("team_members")
    .select("id, email, role, status, created_at")
    .eq("company_id", scope.companyId)
    .order("created_at", { ascending: false });

  if (error) {
    return fail("Failed to fetch team members.", 500, error.message);
  }
  return ok(data ?? []);
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  if (!["owner", "admin", "super_admin"].includes(scoped.role ?? "")) {
    return fail("Owner/Admin access required.", 403);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`settings:team:invite:${scope.companyId}`, 25, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  const body = (await request.json()) as TeamInvitePayload;
  if (!body.email || !body.role) {
    return fail("email and role are required.", 400);
  }

  const { data, error } = await supabaseServer
    .from("team_members")
    .upsert(
      {
        company_id: scope.companyId,
        email: body.email.toLowerCase().trim(),
        role: body.role,
        status: "invited",
        invited_by: scope.userId ?? null,
      },
      { onConflict: "company_id,email" },
    )
    .select("id, email, role, status, created_at")
    .single();

  if (error || !data) {
    return fail("Failed to invite team member.", 500, error?.message);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "team_member_invited",
    resource: "team_members",
    details: {
      email: data.email,
      role: data.role,
    },
  });

  return ok(data, 201);
}

export async function DELETE(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  if (!["owner", "admin", "super_admin"].includes(scoped.role ?? "")) {
    return fail("Owner/Admin access required.", 403);
  }
  const scope = scoped.scope;

  const body = (await request.json()) as TeamRevokePayload;
  if (!body.email) {
    return fail("email is required.", 400);
  }

  const { error } = await supabaseServer
    .from("team_members")
    .update({ status: "revoked" })
    .eq("company_id", scope.companyId)
    .eq("email", body.email.toLowerCase().trim());

  if (error) {
    return fail("Failed to revoke team member.", 500, error.message);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: scope.userId ?? null,
    action: "team_member_revoked",
    resource: "team_members",
    details: { email: body.email.toLowerCase().trim() },
  });

  return ok({ revoked: true });
}
