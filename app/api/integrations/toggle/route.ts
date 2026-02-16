import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import type { IntegrationPlatform } from "@/lib/types";
import { supabaseServer } from "@/lib/supabase-server";

type TogglePayload = {
  platform: IntegrationPlatform;
  isActive: boolean;
};

export async function PUT(request: Request) {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return fail("Missing x-company-id header.", 401);
  }

  const body = (await request.json()) as TogglePayload;
  if (!body.platform || typeof body.isActive !== "boolean") {
    return fail("platform and isActive are required.", 400);
  }

  const { data, error } = await supabaseServer
    .from("integrations")
    .update({ is_active: body.isActive })
    .eq("company_id", scope.companyId)
    .eq("platform", body.platform)
    .select("*")
    .single();

  if (error || !data) {
    return fail("Failed to update integration status.", 500, error?.message);
  }

  return ok(data);
}
