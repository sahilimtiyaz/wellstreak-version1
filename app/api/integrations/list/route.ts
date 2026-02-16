import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const { data, error } = await supabaseServer
    .from("integrations")
    .select("*")
    .eq("company_id", scope.companyId)
    .order("created_at", { ascending: false });

  if (error) {
    return fail("Failed to fetch integrations.", 500, error.message);
  }

  return ok(data ?? []);
}
