import { NextResponse } from "next/server";
import {
  buildCompanyCreatePayloadVariants,
  isCompaniesCompatibilityRetryError,
  normalizeCompanyRecord,
} from "@/lib/company-profile";
import { FREE_TRIAL_DAYS } from "@/lib/constants";
import { ensureCompanySubscriptionRecord } from "@/lib/subscription";
import { getSupabaseConfigRefs, supabaseServer } from "@/lib/supabase-server";
import { buildUserProfilePayload, isUsersEmailColumnMissing } from "@/lib/user-profile";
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

function parseBearerToken(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization) {
    return null;
  }

  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return null;
  }

  const token = match[1]?.trim();
  return token || null;
}

function shouldEnforceAccessToken() {
  const configured = process.env.ENFORCE_ACCESS_TOKEN;
  if (typeof configured === "string") {
    return configured.toLowerCase() !== "false";
  }
  return process.env.NODE_ENV === "production";
}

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

  const bearerToken = parseBearerToken(request);
  const enforceAccessToken = shouldEnforceAccessToken();
  let resolvedUserId = scope.userId ?? null;

  if (requireUser && enforceAccessToken && !bearerToken) {
    return {
      ok: false,
      status: 401,
      message: "Missing Authorization bearer token.",
    };
  }

  if (bearerToken) {
    const authResult = await supabaseServer.auth.getUser(bearerToken);
    const authUser = authResult.data.user;
    if (authResult.error || !authUser?.id) {
      return {
        ok: false,
        status: 401,
        message: "Invalid or expired authentication session.",
        details: authResult.error?.message,
      };
    }

    if (scope.userId && scope.userId !== authUser.id) {
      return {
        ok: false,
        status: 403,
        message: "User identity mismatch in request headers.",
      };
    }
    resolvedUserId = authUser.id;
  }

  if (requireUser && !resolvedUserId) {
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

  let resolvedCompany = companyResult.data;
  if (companyResult.error || !resolvedCompany) {
    const repaired = await attemptMissingCompanyRepair(scope);
    if (!repaired) {
      const refs = getSupabaseConfigRefs();
      const envHint = refs.hasMismatch
        ? `Supabase env mismatch detected (url:${refs.urlRef ?? "?"}, anon:${refs.anonRef ?? "?"}, service:${refs.serviceRef ?? "?"}).`
        : null;
      return {
        ok: false,
        status: 404,
        message: "Company not found.",
        details: [companyResult.error?.message, envHint].filter(Boolean).join(" "),
      };
    }

    const recheckCompany = await supabaseServer
      .from("companies")
      .select("id, is_banned")
      .eq("id", scope.companyId)
      .maybeSingle();
    if (recheckCompany.error || !recheckCompany.data) {
      return {
        ok: false,
        status: 404,
        message: "Company not found.",
        details: recheckCompany.error?.message ?? "Workspace repair failed.",
      };
    }
    if (recheckCompany.data.is_banned) {
      return {
        ok: false,
        status: 403,
        message: "Workspace access disabled.",
      };
    }

    resolvedCompany = recheckCompany.data;
  }

  if (resolvedCompany.is_banned) {
    return {
      ok: false,
      status: 403,
      message: "Workspace access disabled.",
    };
  }

  let role: string | null = null;
  if (resolvedUserId) {
    const userResult = await supabaseServer
      .from("users")
      .select("role, company_id")
      .eq("id", resolvedUserId)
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
    scope: {
      companyId: scope.companyId,
      userId: resolvedUserId ?? undefined,
    },
    role,
    subscriptionStatus,
  };
}

async function upsertUserForRepair(userId: string, companyId: string) {
  const withEmail = await supabaseServer
    .from("users")
    .upsert(
      buildUserProfilePayload({
        id: userId,
        email: `${userId}@wellstreakai.local`,
        fullName: "Workspace Owner",
        role: "owner",
        includeEmail: true,
      }),
      { onConflict: "id" },
    )
    .select("id, company_id, role")
    .single();

  if (withEmail.error && isUsersEmailColumnMissing(withEmail.error)) {
    const withoutEmail = await supabaseServer
      .from("users")
      .upsert(
        buildUserProfilePayload({
          id: userId,
          fullName: "Workspace Owner",
          role: "owner",
          includeEmail: false,
        }),
        { onConflict: "id" },
      )
      .select("id, company_id, role")
      .single();
    if (withoutEmail.error || !withoutEmail.data) {
      return null;
    }

    const link = await supabaseServer.from("users").update({ company_id: companyId }).eq("id", userId);
    if (link.error) {
      return null;
    }

    return withoutEmail.data;
  }

  if (withEmail.error || !withEmail.data) {
    return null;
  }

  const link = await supabaseServer.from("users").update({ company_id: companyId }).eq("id", userId);
  if (link.error) {
    return null;
  }

  return withEmail.data;
}

async function attemptMissingCompanyRepair(scope: CompanyScopedHeaders) {
  if (!scope.userId) {
    return false;
  }

  let userRecord = await supabaseServer
    .from("users")
    .select("id, company_id, role")
    .eq("id", scope.userId)
    .maybeSingle();

  if (userRecord.error) {
    return false;
  }

  if (!userRecord.data) {
    const repairedUser = await upsertUserForRepair(scope.userId, scope.companyId);
    if (!repairedUser) {
      return false;
    }
    userRecord = {
      data: repairedUser,
      error: null,
      count: null,
      status: 200,
      statusText: "OK",
    };
  }

  const currentCompanyId = userRecord.data?.company_id as string | null;
  const currentRole = (userRecord.data?.role as string | null) ?? "owner";
  if (currentCompanyId && currentCompanyId !== scope.companyId && currentRole !== "super_admin") {
    return false;
  }

  if (!currentCompanyId) {
    const linkResult = await supabaseServer
      .from("users")
      .update({ company_id: scope.companyId })
      .eq("id", scope.userId);
    if (linkResult.error) {
      return false;
    }
  }

  const trialEndsAtDate = new Date();
  trialEndsAtDate.setDate(trialEndsAtDate.getDate() + FREE_TRIAL_DAYS);
  const trialEndsAtIso = trialEndsAtDate.toISOString();

  let createdCompany: Record<string, unknown> | null = null;
  for (const payload of buildCompanyCreatePayloadVariants({
    companyName: "Workspace",
    industry: "General",
    size: "1-10",
    country: "IN",
    selectedPlan: "single_monthly",
    trialEndsAt: trialEndsAtIso,
  })) {
    const companyInsert = await supabaseServer
      .from("companies")
      .insert({ id: scope.companyId, ...payload })
      .select("*")
      .single();

    if (!companyInsert.error && companyInsert.data) {
      createdCompany = companyInsert.data as Record<string, unknown>;
      break;
    }

    if (companyInsert.error?.message?.toLowerCase().includes("duplicate key value")) {
      const existing = await supabaseServer
        .from("companies")
        .select("*")
        .eq("id", scope.companyId)
        .maybeSingle();
      if (!existing.error && existing.data) {
        createdCompany = existing.data as Record<string, unknown>;
        break;
      }
    }

    if (!isCompaniesCompatibilityRetryError(companyInsert.error)) {
      break;
    }
  }

  if (!createdCompany) {
    return false;
  }

  const normalized = normalizeCompanyRecord(createdCompany, {
    companyName: "Workspace",
    selectedPlan: "single_monthly",
    trialEndsAt: trialEndsAtIso,
  });
  if (!normalized) {
    return false;
  }

  const subscription = await ensureCompanySubscriptionRecord({
    companyId: normalized.id,
    planType: normalized.subscriptionPlan ?? "single_monthly",
    trialEndsAt: normalized.trialEndsAt,
  });
  if (!subscription.ok) {
    return false;
  }

  await supabaseServer.from("onboarding_profiles").upsert({
    user_id: scope.userId,
    company_id: normalized.id,
    goals: [],
    referral_source: null,
    completed_at: null,
  });

  return true;
}

