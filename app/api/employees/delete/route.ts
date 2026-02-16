import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

type DeleteEmployeePayload = {
  employeeId: string;
};

export async function DELETE(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const body = (await request.json()) as DeleteEmployeePayload;
  if (!body.employeeId) {
    return fail("employeeId is required.", 400);
  }

  const { error } = await supabaseServer
    .from("employees")
    .delete()
    .eq("id", body.employeeId)
    .eq("company_id", scope.companyId);

  if (error) {
    return fail("Failed to delete employee.", 500, error.message);
  }

  return ok({ deleted: true });
}
