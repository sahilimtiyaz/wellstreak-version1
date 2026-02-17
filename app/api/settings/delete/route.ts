import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type DeletePayload = {
  confirmText: string;
};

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
  const scope = scoped.scope;
  const userId = scope.userId ?? "";

  const body = (await request.json()) as DeletePayload;
  if (body.confirmText !== "DELETE") {
    return fail("Confirmation text mismatch. Type DELETE to continue.", 400);
  }

  const { data: user } = await supabaseServer
    .from("users")
    .select("id, role")
    .eq("id", userId)
    .maybeSingle();

  if (!user || !["owner", "super_admin"].includes(user.role)) {
    return fail("Only owner/super_admin can delete workspace.", 403);
  }

  const { error } = await supabaseServer
    .from("companies")
    .update({ is_banned: true })
    .eq("id", scope.companyId);

  if (error) {
    return fail("Failed to disable workspace.", 500, error.message);
  }

  await logAuditEvent({
    companyId: scope.companyId,
    userId: userId || null,
    action: "workspace_disabled",
    resource: "companies",
    details: {},
  });

  return ok({
    disabled: true,
    message: "Workspace has been disabled. Contact support to restore.",
  });
}
