import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type BanPayload = {
  companyId: string;
  isBanned: boolean;
};

async function assertSuperAdmin(userId: string | undefined) {
  if (!userId) {
    return false;
  }
  const { data } = await supabaseServer.from("users").select("role").eq("id", userId).maybeSingle();
  return data?.role === "super_admin";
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

  const isSuperAdmin = await assertSuperAdmin(scope.userId);
  if (!isSuperAdmin) {
    return fail("Super admin access required.", 403);
  }

  const body = (await request.json()) as BanPayload;
  if (!body.companyId || typeof body.isBanned !== "boolean") {
    return fail("companyId and isBanned are required.", 400);
  }

  const { error } = await supabaseServer
    .from("companies")
    .update({ is_banned: body.isBanned })
    .eq("id", body.companyId);

  if (error) {
    return fail("Failed to update company status.", 500, error.message);
  }

  await logAuditEvent({
    companyId: body.companyId,
    userId: scope.userId ?? null,
    action: body.isBanned ? "company_banned" : "company_unbanned",
    resource: "companies",
    details: {},
  });

  return ok({ companyId: body.companyId, isBanned: body.isBanned });
}
