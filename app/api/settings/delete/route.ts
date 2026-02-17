import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type DeletePayload = {
  confirmText: string;
};

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId || !scope.userId) {
    return fail("Missing workspace headers.", 401);
  }

  const body = (await request.json()) as DeletePayload;
  if (body.confirmText !== "DELETE") {
    return fail("Confirmation text mismatch. Type DELETE to continue.", 400);
  }

  const { data: user } = await supabaseServer
    .from("users")
    .select("id, role")
    .eq("id", scope.userId)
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
    userId: scope.userId,
    action: "workspace_disabled",
    resource: "companies",
    details: {},
  });

  return ok({
    disabled: true,
    message: "Workspace has been disabled. Contact support to restore.",
  });
}

