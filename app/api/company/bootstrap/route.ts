import { fail, ok } from "@/lib/api";
import {
  buildCompanyCreatePayloadVariants,
  isCompaniesCompatibilityRetryError,
  normalizeCompanyRecord,
} from "@/lib/company-profile";
import { FREE_TRIAL_DAYS } from "@/lib/constants";
import { isSameOriginRequest } from "@/lib/security";
import { ensureCompanySubscriptionRecord } from "@/lib/subscription";
import { assertSupabaseServerConfig, supabaseServer } from "@/lib/supabase-server";
import { buildUserProfilePayload, isUsersEmailColumnMissing } from "@/lib/user-profile";
import { sendWorkspaceWelcomeEmail } from "@/lib/workspace-email";

type BootstrapPayload = {
  userId?: string;
  email?: string;
  fullName?: string;
  companyName?: string;
  selectedPlan?: string;
  restoreOnly?: boolean;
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

async function companyExists(companyId: string) {
  const result = await supabaseServer.from("companies").select("id").eq("id", companyId).maybeSingle();
  return Boolean(result.data?.id);
}

async function findRecoverableCompanyId(params: { userId: string; email?: string }) {
  const onboardingLookup = await supabaseServer
    .from("onboarding_profiles")
    .select("company_id, completed_at, created_at")
    .eq("user_id", params.userId)
    .not("company_id", "is", null)
    .order("completed_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(10);

  if (!onboardingLookup.error) {
    for (const row of onboardingLookup.data ?? []) {
      const candidate = typeof row.company_id === "string" ? row.company_id : null;
      if (!candidate) {
        continue;
      }
      const exists = await companyExists(candidate);
      if (exists) {
        return candidate;
      }
    }
  }

  const normalizedEmail = params.email?.trim().toLowerCase();
  if (!normalizedEmail) {
    return null;
  }

  const teamLookup = await supabaseServer
    .from("team_members")
    .select("company_id, status, created_at")
    .ilike("email", normalizedEmail)
    .in("status", ["active", "invited"])
    .order("created_at", { ascending: false })
    .limit(5);

  if (teamLookup.error) {
    return null;
  }

  for (const row of teamLookup.data ?? []) {
    const candidate = typeof row.company_id === "string" ? row.company_id : null;
    if (!candidate) {
      continue;
    }
    const exists = await companyExists(candidate);
    if (exists) {
      return candidate;
    }
  }

  return null;
}

async function ensureUser(params: { userId: string; email?: string; fullName?: string }) {
  const email = params.email?.trim() || `${params.userId}@wellstreakai.local`;
  const fullName = params.fullName?.trim() || email.split("@")[0] || "Workspace Owner";

  const upsertWithEmail = await supabaseServer
    .from("users")
    .upsert(
      buildUserProfilePayload({
        id: params.userId,
        email,
        fullName,
        role: "owner",
        includeEmail: true,
      }),
      { onConflict: "id" },
    )
    .select("id, company_id")
    .single();

  if (upsertWithEmail.error && isUsersEmailColumnMissing(upsertWithEmail.error)) {
    const upsertWithoutEmail = await supabaseServer
      .from("users")
      .upsert(
        buildUserProfilePayload({
          id: params.userId,
          fullName,
          role: "owner",
          includeEmail: false,
        }),
        { onConflict: "id" },
      )
      .select("id, company_id")
      .single();

    if (upsertWithoutEmail.error || !upsertWithoutEmail.data) {
      return {
        ok: false as const,
        error: upsertWithoutEmail.error?.message ?? "Failed to create user profile.",
        data: null,
      };
    }

    return {
      ok: true as const,
      error: null,
      data: upsertWithoutEmail.data,
    };
  }

  if (upsertWithEmail.error || !upsertWithEmail.data) {
    return {
      ok: false as const,
      error: upsertWithEmail.error?.message ?? "Failed to create user profile.",
      data: null,
    };
  }

  return {
    ok: true as const,
    error: null,
    data: upsertWithEmail.data,
  };
}

async function createCompany(params: { companyName: string; selectedPlan: string }) {
  const trialEndsAt = new Date();
  trialEndsAt.setDate(trialEndsAt.getDate() + FREE_TRIAL_DAYS);

  let lastError: string | null = null;
  for (const payload of buildCompanyCreatePayloadVariants({
    companyName: params.companyName,
    industry: "General",
    size: "1-10",
    country: "IN",
    selectedPlan: params.selectedPlan,
    trialEndsAt: trialEndsAt.toISOString(),
  })) {
    const result = await supabaseServer.from("companies").insert(payload).select("*").single();
    if (!result.error && result.data) {
      const normalized = normalizeCompanyRecord(result.data as Record<string, unknown>, {
        companyName: params.companyName,
        selectedPlan: params.selectedPlan,
        trialEndsAt: trialEndsAt.toISOString(),
      });
      if (!normalized) {
        return {
          ok: false as const,
          error: "Failed to normalize company record.",
          data: null,
        };
      }
      return {
        ok: true as const,
        error: null,
        data: normalized,
      };
    }
    lastError = result.error?.message ?? lastError;
    if (!isCompaniesCompatibilityRetryError(result.error)) {
      break;
    }
  }

  return {
    ok: false as const,
    error: lastError ?? "Failed to create company.",
    data: null,
  };
}

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return fail("Invalid request origin.", 403);
    }

    assertSupabaseServerConfig();

    const body = (await request.json().catch(() => ({}))) as BootstrapPayload;
    let userId = body.userId ?? request.headers.get("x-user-id") ?? "";
    const bearerToken = parseBearerToken(request);
    if (bearerToken) {
      const authResult = await supabaseServer.auth.getUser(bearerToken);
      if (authResult.error || !authResult.data.user?.id) {
        return fail("Invalid or expired authentication session.", 401, authResult.error?.message);
      }
      if (userId && userId !== authResult.data.user.id) {
        return fail("User identity mismatch in request headers.", 403);
      }
      userId = authResult.data.user.id;
    }
    if (!userId) {
      return fail("Missing userId.", 400);
    }

    const userResult = await ensureUser({
      userId,
      email: body.email,
      fullName: body.fullName,
    });
    if (!userResult.ok || !userResult.data) {
      return fail("Failed to bootstrap user profile.", 500, userResult.error);
    }

    let companyId = userResult.data.company_id as string | null;
    let trialEndsAt: string | null = null;
    let createdCompany = false;
    let restoredCompany = false;
    const selectedPlan = body.selectedPlan ?? "single_monthly";
    const restoreOnly = body.restoreOnly === true;

    const linkCompanyToUser = async (targetCompanyId: string) => {
      const { error: linkError } = await supabaseServer
        .from("users")
        .update({ company_id: targetCompanyId })
        .eq("id", userId);
      return linkError;
    };

    if (companyId) {
      const existingCompany = await companyExists(companyId);
      if (!existingCompany) {
        companyId = null;
      }
    }

    if (!companyId) {
      const recoveredCompanyId = await findRecoverableCompanyId({
        userId,
        email: body.email,
      });

      if (recoveredCompanyId) {
        companyId = recoveredCompanyId;
        restoredCompany = true;
        const linkError = await linkCompanyToUser(companyId);
        if (linkError) {
          return fail("Recovered workspace but user linking failed.", 500, linkError.message);
        }
      }
    }

    if (!companyId && restoreOnly) {
      return ok({
        userId,
        companyId: null,
        createdCompany: false,
        restoredCompany: false,
        subscriptionStatus: null,
        trialEndsAt: null,
      });
    }

    if (!companyId) {
      const companyResult = await createCompany({
        companyName: body.companyName?.trim() || "Workspace",
        selectedPlan,
      });
      if (!companyResult.ok || !companyResult.data) {
        return fail("Failed to bootstrap company.", 500, companyResult.error);
      }

      companyId = companyResult.data.id;
      trialEndsAt = companyResult.data.trialEndsAt;
      createdCompany = true;

      const linkError = await linkCompanyToUser(companyId);
      if (linkError) {
        return fail("Company created but user linking failed.", 500, linkError.message);
      }
    } else {
      const { data: existingCompany, error: existingCompanyError } = await supabaseServer
        .from("companies")
        .select("*")
        .eq("id", companyId)
        .maybeSingle();
      if (existingCompanyError) {
        return fail("Failed to verify existing company.", 500, existingCompanyError.message);
      }

      const normalized = normalizeCompanyRecord(existingCompany as Record<string, unknown>);
      if (!normalized) {
        const repairedCompany = await createCompany({
          companyName: body.companyName?.trim() || "Workspace",
          selectedPlan,
        });
        if (!repairedCompany.ok || !repairedCompany.data) {
          return fail("Failed to repair missing company profile.", 500, repairedCompany.error);
        }

        companyId = repairedCompany.data.id;
        trialEndsAt = repairedCompany.data.trialEndsAt;
        createdCompany = true;

        const linkError = await linkCompanyToUser(companyId);
        if (linkError) {
          return fail("Company repaired but user linking failed.", 500, linkError.message);
        }
      } else {
        trialEndsAt = normalized.trialEndsAt ?? null;
      }
    }

    const subscriptionResult = await ensureCompanySubscriptionRecord({
      companyId,
      planType: selectedPlan,
      trialEndsAt,
    });
    if (!subscriptionResult.ok) {
      return fail("Failed to bootstrap subscription.", 500, subscriptionResult.error);
    }

    await supabaseServer.from("onboarding_profiles").upsert({
      user_id: userId,
      company_id: companyId,
      goals: [],
      referral_source: null,
      completed_at: null,
    });

    if (createdCompany) {
      void sendWorkspaceWelcomeEmail({
        userId,
        companyId,
        email: body.email ?? null,
        fullName: body.fullName ?? null,
      }).then((result) => {
        if (!result.ok) {
          console.error("[workspace-welcome-email]", result.error);
        }
      });
    }

    return ok({
      userId,
      companyId,
      createdCompany,
      restoredCompany,
      subscriptionStatus: subscriptionResult.record?.status ?? "trial",
      trialEndsAt: subscriptionResult.record?.trial_ends_at ?? trialEndsAt,
    });
  } catch (error) {
    return fail("Unexpected error during workspace bootstrap.", 500, String(error));
  }
}

