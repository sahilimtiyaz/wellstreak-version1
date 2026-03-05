import { fail, ok, resolveCompanyScope } from "@/lib/api";
import { isSameOriginRequest } from "@/lib/security";
import { createWidgetToken } from "@/lib/widget-token";

type WidgetTokenPayload = {
  origin?: string;
  ttlSeconds?: number;
};

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return fail("Invalid request origin.", 403);
  }

  const scoped = await resolveCompanyScope(request, {
    requireUser: true,
    requireActiveSubscription: true,
  });
  if (!scoped.ok) {
    return fail(scoped.message, scoped.status, scoped.details);
  }
  const scope = scoped.scope;

  const body = (await request.json().catch(() => ({}))) as WidgetTokenPayload;
  const origin = body.origin?.trim() ?? "";
  if (!origin) {
    return fail("origin is required.", 400);
  }

  try {
    const token = createWidgetToken({
      companyId: scope.companyId,
      origin,
      ttlSeconds: body.ttlSeconds,
    });

    return ok({
      companyId: scope.companyId,
      ...token,
    });
  } catch (error) {
    return fail(
      "Failed to issue widget token.",
      400,
      error instanceof Error ? error.message : String(error),
    );
  }
}
