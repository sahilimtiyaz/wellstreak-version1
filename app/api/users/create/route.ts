import { fail, ok } from "@/lib/api";
import { isSameOriginRequest } from "@/lib/security";
import { assertSupabaseServerConfig, supabaseServer } from "@/lib/supabase-server";
import { buildUserProfilePayload, isUsersEmailColumnMissing } from "@/lib/user-profile";

type CreateUserPayload = {
  id: string;
  email?: string;
  fullName?: string;
  role?: "owner" | "admin" | "member";
};

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return fail("Invalid request origin.", 403);
    }

    assertSupabaseServerConfig();

    const body = (await request.json()) as CreateUserPayload;
    if (!body.id) {
      return fail("id is required.", 400);
    }
    const requestUserId = request.headers.get("x-user-id");
    if (!requestUserId || requestUserId !== body.id) {
      return fail("x-user-id header mismatch.", 401);
    }

    const resolvedEmail = body.email?.trim() || `${body.id}@wellstreakai.local`;
    const resolvedFullName = body.fullName?.trim() || resolvedEmail.split("@")[0] || "Workspace Owner";
    const resolvedRole = body.role ?? "owner";

    const withEmail = await supabaseServer
      .from("users")
      .upsert(
        buildUserProfilePayload({
          id: body.id,
          email: resolvedEmail,
          fullName: resolvedFullName,
          role: resolvedRole,
          includeEmail: true,
        }),
        { onConflict: "id" },
      )
      .select("id, full_name, role, company_id")
      .single();

    if (withEmail.error && isUsersEmailColumnMissing(withEmail.error)) {
      const withoutEmail = await supabaseServer
        .from("users")
        .upsert(
          buildUserProfilePayload({
            id: body.id,
            fullName: resolvedFullName,
            role: resolvedRole,
            includeEmail: false,
          }),
          { onConflict: "id" },
        )
        .select("id, full_name, role, company_id")
        .single();

      if (withoutEmail.error || !withoutEmail.data) {
        return fail("Failed to create user profile.", 500, withoutEmail.error?.message);
      }

      return ok(withoutEmail.data, 201);
    }

    if (withEmail.error || !withEmail.data) {
      return fail("Failed to create user profile.", 500, withEmail.error?.message);
    }

    return ok(withEmail.data, 201);
  } catch (error) {
    return fail("Failed to create user profile.", 500, String(error));
  }
}

