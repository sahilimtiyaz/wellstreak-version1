import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import type { CompanyScopedHeaders } from "@/lib/types";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    {
      ok: false,
      error: {
        message,
        details: details ?? null,
      },
    },
    { status },
  );
}

export function readCompanyScopedHeaders(request: Request): CompanyScopedHeaders | null {
  const companyId = request.headers.get("x-company-id");
  const userId = request.headers.get("x-user-id") ?? undefined;

  if (!companyId) {
    return null;
  }

  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuidPattern.test(companyId)) {
    return null;
  }
  if (userId && !uuidPattern.test(userId)) {
    return null;
  }

  return { companyId, userId };
}

type ResolveScopeOptions = {
  requireUser?: boolean;
  allowWidget?: boolean;
  requireActiveSubscription?: boolean;
};

type ResolvedScope =
  | {
      ok: true;
      scope: CompanyScopedHeaders;
      role: string | null;
      subscriptionStatus: string | null;
    }
  | {
      ok: false;
      status: number;
      message: string;
      details?: string;
    };

export async function resolveCompanyScope(
  request: Request,
  options?: ResolveScopeOptions,
): Promise<ResolvedScope> {
  const scope = readCompanyScopedHeaders(request);
  if (!scope?.companyId) {
    return {
      ok: false,
      status: 401,
      message: "Missing x-company-id header.",
    };
  }

  const requireUser = options?.requireUser ?? true;
  const allowWidget = options?.allowWidget ?? false;
  const requireActiveSubscription = options?.requireActiveSubscription ?? false;

  if (requireUser && !scope.userId) {
    return {
      ok: false,
      status: 401,
      message: "Missing x-user-id header.",
    };
  }

  const companyResult = await supabaseServer
    .from("companies")
    .select("id, is_banned")
    .eq("id", scope.companyId)
    .maybeSingle();

  if (companyResult.error || !companyResult.data) {
    return {
      ok: false,
      status: 404,
      message: "Company not found.",
      details: companyResult.error?.message,
    };
  }

  if (companyResult.data.is_banned) {
    return {
      ok: false,
      status: 403,
      message: "Workspace access disabled.",
    };
  }

  let role: string | null = null;
  if (scope.userId) {
    const userResult = await supabaseServer
      .from("users")
      .select("role, company_id")
      .eq("id", scope.userId)
      .maybeSingle();

    if (userResult.error || !userResult.data) {
      return {
        ok: false,
        status: 401,
        message: "User profile not found.",
        details: userResult.error?.message,
      };
    }

    const linkedCompany = userResult.data.company_id as string | null;
    if (linkedCompany !== scope.companyId && userResult.data.role !== "super_admin") {
      return {
        ok: false,
        status: 403,
        message: "User is not authorized for this workspace.",
      };
    }
    role = userResult.data.role as string;
  } else if (!allowWidget) {
    return {
      ok: false,
      status: 401,
      message: "Missing x-user-id header.",
    };
  }

  const subscriptionResult = await supabaseServer
    .from("subscriptions")
    .select("status")
    .eq("company_id", scope.companyId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const subscriptionStatus = (subscriptionResult.data?.status as string | null) ?? null;

  if (requireActiveSubscription && subscriptionStatus && ["expired", "cancelled", "past_due"].includes(subscriptionStatus)) {
    return {
      ok: false,
      status: 402,
      message: "Subscription inactive. Upgrade or renew to continue.",
    };
  }

  return {
    ok: true,
    scope,
    role,
    subscriptionStatus,
  };
}
