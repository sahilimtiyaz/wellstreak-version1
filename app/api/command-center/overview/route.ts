import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { checkRateLimit } from "@/lib/security";
import { generateBusinessCommandCenterSnapshot } from "@/services/businessInsightEngine";

export async function GET(request: Request) {
  const scoped = await resolveCompanyScope(request, { requireUser: true });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const limiter = checkRateLimit(`command-center:overview:${scope.companyId}`, 120, 60_000);
  if (!limiter.allowed) {
    return fail("Rate limit exceeded. Try again shortly.", 429);
  }

  try {
    const data = await generateBusinessCommandCenterSnapshot(scope.companyId, { persist: true });
    return ok(data);
  } catch (error) {
    return fail("Failed to build command center overview.", 500, String(error));
  }
}

