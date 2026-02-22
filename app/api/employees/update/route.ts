import { fail, ok, resolveCompanyScope } from "@/lib/api";
import type { EmployeeRole } from "@/lib/types";
import { supabaseServer } from "@/lib/supabase-server";

type UpdateEmployeePayload = {
  employeeId: string;
  role?: EmployeeRole;
  tone?: string;
  isActive?: boolean;
  allowedActions?: string[];
  escalationRules?: string[];
  platformRules?: string[];
};

export async function PUT(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const body = (await request.json()) as UpdateEmployeePayload;
  if (!body.employeeId) {
    return fail("employeeId is required.", 400);
  }

  const payload = {
    ...(body.role ? { role: body.role } : {}),
    ...(body.tone ? { tone: body.tone } : {}),
    ...(typeof body.isActive === "boolean" ? { is_active: body.isActive } : {}),
    ...(body.allowedActions ? { allowed_actions: body.allowedActions } : {}),
    ...(body.escalationRules ? { escalation_rules: body.escalationRules } : {}),
    ...(body.platformRules ? { platform_behavior_rules: body.platformRules } : {}),
  };

  const { data, error } = await supabaseServer
    .from("employees")
    .update(payload)
    .eq("id", body.employeeId)
    .eq("company_id", scope.companyId)
    .select("*")
    .single();

  if (error || !data) {
    return fail("Failed to update employee.", 500, error?.message);
  }

  return ok(data);
}
