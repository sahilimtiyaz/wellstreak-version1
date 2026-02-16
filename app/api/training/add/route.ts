import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import type { TrainingKnowledgeType } from "@/lib/types";
import { supabaseServer } from "@/lib/supabase-server";

type TrainingPayload = {
  employeeId: string;
  knowledgeType: TrainingKnowledgeType;
  content: string;
};

export async function POST(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const body = (await request.json()) as TrainingPayload;
  if (!body.employeeId || !body.knowledgeType || !body.content) {
    return fail("employeeId, knowledgeType, and content are required.", 400);
  }

  const { data: employee } = await supabaseServer
    .from("employees")
    .select("id")
    .eq("id", body.employeeId)
    .eq("company_id", scope.companyId)
    .single();

  if (!employee) {
    return fail("Employee not found for this company.", 404);
  }

  const { data, error } = await supabaseServer
    .from("employee_training")
    .insert({
      employee_id: body.employeeId,
      knowledge_type: body.knowledgeType,
      content: body.content,
    })
    .select("*")
    .single();

  if (error || !data) {
    return fail("Failed to add training content.", 500, error?.message);
  }

  return ok(data, 201);
}
