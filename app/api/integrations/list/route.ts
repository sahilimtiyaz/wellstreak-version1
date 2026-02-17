import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const { data, error } = await supabaseServer
    .from("integrations")
    .select("*")
    .eq("company_id", scope.companyId)
    .order("created_at", { ascending: false });

  if (error) {
    return fail("Failed to fetch integrations.", 500, error.message);
  }

  const sanitized = (data ?? []).map((row) => {
    const output = { ...row } as Record<string, unknown>;
    delete output.access_token;
    return output;
  });

  return ok(sanitized);
}
