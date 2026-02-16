import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const { data, error } = await supabaseServer
    .from("companies")
    .select("*")
    .eq("id", scope.companyId)
    .single();

  if (error || !data) {
    return fail("Company not found.", 404, error?.message);
  }

  return ok(data);
}
