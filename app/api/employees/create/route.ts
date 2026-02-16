import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import type { EmployeeRole } from "@/lib/types";
import { supabaseServer } from "@/lib/supabase-server";

type CreateEmployeePayload = {
  role: EmployeeRole;
  tone: string;
  allowedActions: string[];
  escalationRules: string[];
  platformRules: string[];
};

export async function POST(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const body = (await request.json()) as CreateEmployeePayload;
  if (!body.role || !body.tone) {
    return fail("role and tone are required.", 400);
  }

  const { data, error } = await supabaseServer
    .from("employees")
    .insert({
      company_id: scope.companyId,
      role: body.role,
      tone: body.tone,
      is_active: true,
      allowed_actions: body.allowedActions ?? [],
      escalation_rules: body.escalationRules ?? [],
      platform_behavior_rules: body.platformRules ?? [],
    })
    .select("*")
    .single();

  if (error || !data) {
    return fail("Failed to create employee.", 500, error?.message);
  }

  return ok(data, 201);
}
