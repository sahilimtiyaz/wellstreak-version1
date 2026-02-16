import { fail, ok } from "@/lib/api";
import { supabaseServer } from "@/lib/supabase-server";

type CreateUserPayload = {
  id: string;
  email: string;
  fullName: string;
  role: "owner" | "admin" | "member";
};

export async function POST(request: Request) {
  const body = (await request.json()) as CreateUserPayload;
  if (!body.id || !body.email || !body.fullName || !body.role) {
    return fail("id, email, fullName and role are required.", 400);
  }

  const { data, error } = await supabaseServer
    .from("users")
    .upsert(
      {
        id: body.id,
        email: body.email,
        full_name: body.fullName,
        role: body.role,
      },
      { onConflict: "id" },
    )
    .select("id, email, full_name, role")
    .single();

  if (error || !data) {
    return fail("Failed to create user profile.", 500, error?.message);
  }

  return ok(data, 201);
}
