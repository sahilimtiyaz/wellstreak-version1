import { fail, ok } from "@/lib/api";
import { buildFounderOverview } from "@/lib/founder-command-center";
import { isFounderEmail } from "@/lib/founder";
import { checkRateLimit } from "@/lib/security";
import { supabaseServer } from "@/lib/supabase-server";

function parseBearerToken(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

export async function GET(request: Request) {
  const token = parseBearerToken(request);
  if (!token) {
    return fail("Authentication required.", 401);
  }

  const authResult = await supabaseServer.auth.getUser(token);
  const user = authResult.data.user;
  if (authResult.error || !user) {
    return fail("Invalid or expired authentication session.", 401, authResult.error?.message);
  }

  if (!isFounderEmail(user.email)) {
    return fail("Founder access required.", 403);
  }

  const limiter = checkRateLimit(`founder:overview:${user.id}`, 120, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  try {
    const data = await buildFounderOverview();
    return ok(data);
  } catch (error) {
    return fail(
      "Failed to load founder command center.",
      500,
      error instanceof Error ? error.message : String(error),
    );
  }
}
