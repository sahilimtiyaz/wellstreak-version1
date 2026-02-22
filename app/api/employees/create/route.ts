import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { getRoleFoundationTraining } from "@/lib/employee-foundation";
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
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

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

  const foundationTraining = getRoleFoundationTraining(body.role);
  if (foundationTraining.length > 0) {
    const existingTypes = await supabaseServer
      .from("employee_training")
      .select("knowledge_type")
      .eq("employee_id", data.id)
      .in("knowledge_type", foundationTraining.map((item) => item.knowledge_type));

    const existingSet = new Set((existingTypes.data ?? []).map((row) => row.knowledge_type));
    const missing = foundationTraining.filter((item) => !existingSet.has(item.knowledge_type));
    if (missing.length > 0) {
      await supabaseServer.from("employee_training").insert(
        missing.map((item) => ({
          employee_id: data.id,
          knowledge_type: item.knowledge_type,
          content: item.content,
        })),
      );
    }
  }

  return ok(data, 201);
}
