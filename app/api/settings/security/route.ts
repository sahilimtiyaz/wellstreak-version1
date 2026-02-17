import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { isSameOriginRequest, logAuditEvent } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

type SecurityPayload = {
  mfaEnabled: boolean;
};

export async function PUT(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scope = readCompanyScopedHeaders(request);
  if (!scope?.userId) {
    return fail("Missing x-user-id header.", 401);
  }

  const body = (await request.json()) as SecurityPayload;
  if (typeof body.mfaEnabled !== "boolean") {
    return fail("mfaEnabled must be boolean.", 400);
  }

  const { error } = await supabaseServer
    .from("users")
    .update({
      mfa_enabled: body.mfaEnabled,
    })
    .eq("id", scope.userId);

  if (error) {
    return fail("Failed to update security settings.", 500, error.message);
  }

  await logAuditEvent({
    companyId: scope.companyId ?? null,
    userId: scope.userId,
    action: "security_settings_updated",
    resource: "users",
    details: { mfaEnabled: body.mfaEnabled },
  });

  return ok({ updated: true });
}

