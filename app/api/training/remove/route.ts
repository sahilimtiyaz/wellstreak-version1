import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

type RemoveTrainingPayload = {
  trainingId: string;
};

export async function DELETE(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const body = (await request.json()) as RemoveTrainingPayload;
  if (!body.trainingId) {
    return fail("trainingId is required.", 400);
  }

  const { data: training } = await supabaseServer
    .from("employee_training")
    .select("id, employee_id")
    .eq("id", body.trainingId)
    .single();

  if (!training) {
    return fail("Training item not found.", 404);
  }

  const { data: employee } = await supabaseServer
    .from("employees")
    .select("id")
    .eq("id", training.employee_id)
    .eq("company_id", scope.companyId)
    .single();

  if (!employee) {
    return fail("Unauthorized training delete attempt.", 403);
  }

  const { error } = await supabaseServer.from("employee_training").delete().eq("id", body.trainingId);
  if (error) {
    return fail("Failed to remove training item.", 500, error.message);
  }

  return ok({ deleted: true });
}
