import { fail, ok } from "@/lib/api";
import { assertSupabaseServerConfig, supabaseServer } from "@/lib/supabase-server";

type CreateUserPayload = {
  id: string;
  email: string;
  fullName?: string;
  role?: "owner" | "admin" | "member";
};

export async function POST(request: Request) {
  try {
    assertSupabaseServerConfig();

    const body = (await request.json()) as CreateUserPayload;
    if (!body.id || !body.email) {
      return fail("id and email are required.", 400);
    }

    const resolvedFullName = body.fullName?.trim() || body.email.split("@")[0] || "Workspace Owner";
    const resolvedRole = body.role ?? "owner";

    const { data, error } = await supabaseServer
      .from("users")
      .upsert(
        {
          id: body.id,
          email: body.email,
          full_name: resolvedFullName,
          role: resolvedRole,
        },
        { onConflict: "id" },
      )
      .select("id, email, full_name, role")
      .single();

    if (error || !data) {
      return fail("Failed to create user profile.", 500, error?.message);
    }

    return ok(data, 201);
  } catch (error) {
    return fail("Failed to create user profile.", 500, String(error));
  }
}
