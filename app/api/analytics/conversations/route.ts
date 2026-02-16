import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const limitParam = new URL(request.url).searchParams.get("limit");
  const limit = limitParam ? Number.parseInt(limitParam, 10) : 50;
  const safeLimit = Number.isNaN(limit) ? 50 : Math.min(Math.max(limit, 1), 200);

  const { data, error } = await supabaseServer
    .from("conversations")
    .select("id, employee_id, platform, customer_identifier, message, sender, created_at")
    .eq("company_id", scope.companyId)
    .order("created_at", { ascending: false })
    .limit(safeLimit);

  if (error) {
    return fail("Failed to fetch conversation analytics.", 500, error.message);
  }

  return ok(data ?? []);
}
