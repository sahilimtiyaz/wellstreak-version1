import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type SecurityPayload = {
  mfaEnabled: boolean;
};

export async function PUT(request: Request) {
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

  const body = (await request.json()) as SecurityPayload;
  if (typeof body.mfaEnabled !== "boolean") {
    return fail("mfaEnabled must be boolean.", 400);
  }

  const { error } = await supabaseServer
    .from("users")
    .update({
      mfa_enabled: body.mfaEnabled,
    })
    .eq("id", userId);

  if (error) {
    return fail("Failed to update security settings.", 500, error.message);
  }

  await logAuditEvent({
    companyId: scope.companyId ?? null,
    userId: userId || null,
    action: "security_settings_updated",
    resource: "users",
    details: { mfaEnabled: body.mfaEnabled },
  });

  return ok({ updated: true });
}
