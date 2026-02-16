import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

type CompanyUpdatePayload = {
  companyName?: string;
  industry?: string;
  size?: string;
  country?: string;
};

export async function PUT(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const body = (await request.json()) as CompanyUpdatePayload;

  const updatePayload = {
    ...(body.companyName ? { company_name: body.companyName } : {}),
    ...(body.industry ? { industry: body.industry } : {}),
    ...(body.size ? { size: body.size } : {}),
    ...(body.country ? { country: body.country } : {}),
  };

  const { data, error } = await supabaseServer
    .from("companies")
    .update(updatePayload)
    .eq("id", scope.companyId)
    .select("*")
    .single();

  if (error || !data) {
    return fail("Failed to update company.", 500, error?.message);
  }

  return ok(data);
}
