import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const employeeId = new URL(request.url).searchParams.get("employeeId");
  if (!employeeId) {
    return fail("employeeId query parameter is required.", 400);
  }

  const { data: employee } = await supabaseServer
    .from("employees")
    .select("id")
    .eq("id", employeeId)
    .eq("company_id", scope.companyId)
    .single();

  if (!employee) {
    return fail("Employee not found for this company.", 404);
  }

  const { data, error } = await supabaseServer
    .from("employee_training")
    .select("*")
    .eq("employee_id", employeeId)
    .order("created_at", { ascending: false });

  if (error) {
    return fail("Failed to fetch training data.", 500, error.message);
  }

  return ok(data ?? []);
}
