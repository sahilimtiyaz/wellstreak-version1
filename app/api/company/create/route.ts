import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import {
  buildCompanyCreatePayloadVariants,
  buildCompanyUpdatePayloadVariants,
  isCompaniesCompatibilityRetryError,
  normalizeCompanyRecord,
} from "@/lib/company-profile";
import { FREE_TRIAL_DAYS, REFERRAL_COMMISSION_PERCENT, REFERRAL_DISCOUNT_PERCENT } from "@/lib/constants";
import { isOnboardingProfilesMissing } from "@/lib/onboarding-profile";
import { isSameOriginRequest } from "@/lib/security";
import { ensureCompanySubscriptionRecord } from "@/lib/subscription";
import { assertSupabaseServerConfig, supabaseServer } from "@/lib/supabase-server";
import { buildUserProfilePayload, isUsersEmailColumnMissing } from "@/lib/user-profile";
import { sendWorkspaceWelcomeEmail } from "@/lib/workspace-email";

type CompanyCreatePayload = {
  companyName: string;
  industry: string;
  size: string;
  country: string;
  businessGoals: string[];
  referralSource?: string;
  referralCode?: string;
  couponCode?: string;
  selectedPlan: string;
};

type CompanyRow = Record<string, unknown>;

type ResolvedReferral = {
  code: string;
  referrerUserId: string;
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

function toCompanyResponse(company: {
  id: string;
  companyName: string;
  subscriptionPlan: string | null;
  trialEndsAt: string | null;
}) {
  return {
    id: company.id,
    company_name: company.companyName,
    companyName: company.companyName,
    subscription_plan: company.subscriptionPlan,
    subscriptionPlan: company.subscriptionPlan,
    trial_ends_at: company.trialEndsAt,
    trialEndsAt: company.trialEndsAt,
  };
}

function normalizeReferralCode(value?: string) {
  const normalized = value?.trim().toUpperCase().replace(/\s+/g, "") ?? "";
  return normalized.length > 0 ? normalized : null;
}

async function resolveReferral(params: { userId: string; code: string | null }) {
  if (!params.code) {
    return {
      ok: true as const,
      referral: null as ResolvedReferral | null,
      error: null as string | null,
    };
  }

  const { data: referrer, error } = await supabaseServer
    .from("users")
    .select("id, referral_code")
    .eq("referral_code", params.code)
    .maybeSingle();

  if (error) {
    return {
      ok: false as const,
      referral: null as ResolvedReferral | null,
      error: error.message,
    };
  }

  if (!referrer?.id) {
    return {
      ok: false as const,
      referral: null as ResolvedReferral | null,
      error: "Invalid referral code.",
    };
  }

  if (referrer.id === params.userId) {
    return {
      ok: false as const,
      referral: null as ResolvedReferral | null,
      error: "Self-referral is not allowed.",
    };
  }

  return {
    ok: true as const,
    referral: {
      code: params.code,
      referrerUserId: referrer.id,
    },
    error: null as string | null,
  };
}

async function applyReferralIfValid(params: {
  companyId: string;
  userId: string;
  referral: ResolvedReferral | null;
}) {
  if (!params.referral) {
    return {
      ok: true as const,
      error: null as string | null,
      applied: false,
    };
  }

  const existingReferral = await supabaseServer
    .from("referrals")
    .select("id, referrer_user_id")
    .eq("referred_company_id", params.companyId)
    .maybeSingle();

  if (existingReferral.error) {
    return {
      ok: false as const,
      error: existingReferral.error.message,
      applied: false,
    };
  }

  if (existingReferral.data) {
    return {
      ok: true as const,
      error: null as string | null,
      applied: true,
    };
  }

  const insertReferral = await supabaseServer.from("referrals").insert({
    referrer_user_id: params.referral.referrerUserId,
    referred_user_id: params.userId,
    referred_company_id: params.companyId,
    referral_code: params.referral.code,
    commission_percent: REFERRAL_COMMISSION_PERCENT,
    discount_percent: REFERRAL_DISCOUNT_PERCENT,
    status: "pending",
  });
  if (insertReferral.error) {
    return {
      ok: false as const,
      error: insertReferral.error.message,
      applied: false,
    };
  }

  const updateCompany = await supabaseServer
    .from("companies")
    .update({
      referral_code_applied: params.referral.code,
      coupon_code_applied: params.referral.code,
      referral_discount_percent: REFERRAL_DISCOUNT_PERCENT,
    })
    .eq("id", params.companyId);

  if (updateCompany.error) {
    return {
      ok: false as const,
      error: updateCompany.error.message,
      applied: false,
    };
  }

  return {
    ok: true as const,
    error: null as string | null,
    applied: true,
  };
}

async function upsertMissingUser(userId: string) {
  const withEmail = await supabaseServer.from("users").upsert(
    buildUserProfilePayload({
      id: userId,
      email: `${userId}@wellstreakai.local`,
      fullName: "Workspace Owner",
      role: "owner",
      includeEmail: true,
    }),
    { onConflict: "id" },
  );

  if (withEmail.error && isUsersEmailColumnMissing(withEmail.error)) {
    const withoutEmail = await supabaseServer.from("users").upsert(
      buildUserProfilePayload({
        id: userId,
        fullName: "Workspace Owner",
        role: "owner",
        includeEmail: false,
      }),
      { onConflict: "id" },
    );

    return withoutEmail.error;
  }

  return withEmail.error;
}

async function createCompanyRecord(params: {
  companyName: string;
  industry: string;
  size: string;
  country: string;
  selectedPlan: string;
  trialEndsAt: string;
}) {
  let lastErrorMessage: string | null = null;

  const variants = buildCompanyCreatePayloadVariants(params);
  for (const payload of variants) {
    const attempt = await supabaseServer.from("companies").insert(payload).select("*").single();

    if (!attempt.error && attempt.data) {
      return { data: attempt.data as CompanyRow, errorMessage: null };
    }

    lastErrorMessage = attempt.error?.message ?? lastErrorMessage;

    if (!isCompaniesCompatibilityRetryError(attempt.error)) {
      break;
    }
  }

  return {
    data: null,
    errorMessage: lastErrorMessage ?? "Failed to create company profile.",
  };
}

async function updateCompanyRecord(params: {
  companyId: string;
  companyName: string;
  industry: string;
  size: string;
  country: string;
  selectedPlan: string;
}) {
  let lastErrorMessage: string | null = null;

  const variants = buildCompanyUpdatePayloadVariants({
    companyName: params.companyName,
    industry: params.industry,
    size: params.size,
    country: params.country,
    selectedPlan: params.selectedPlan,
  });

  for (const payload of variants) {
    const attempt = await supabaseServer
      .from("companies")
      .update(payload)
      .eq("id", params.companyId)
      .select("*")
      .single();

    if (!attempt.error && attempt.data) {
      return { data: attempt.data as CompanyRow, errorMessage: null };
    }

    lastErrorMessage = attempt.error?.message ?? lastErrorMessage;

    if (!isCompaniesCompatibilityRetryError(attempt.error)) {
      break;
    }
  }

  return {
    data: null,
    errorMessage: lastErrorMessage ?? "Failed to update company profile.",
  };
}

async function upsertOnboardingProfile(params: {
  userId: string;
  companyId: string;
  goals: string[];
  referralSource?: string;
  referralCode?: string | null;
  couponCode?: string | null;
}) {
  const attempt = await supabaseServer.from("onboarding_profiles").upsert({
    user_id: params.userId,
    company_id: params.companyId,
    goals: params.goals,
    referral_source: params.referralSource ?? null,
    referral_code: params.referralCode ?? null,
    coupon_code: params.couponCode ?? null,
    completed_at: new Date().toISOString(),
  });

  if (attempt.error && isOnboardingProfilesMissing(attempt.error)) {
    return { ignored: true as const, error: null };
  }

  return {
    ignored: false as const,
    error: attempt.error,
  };
}

export async function POST(request: Request) {
  try {
    if (!isSameOriginRequest(request)) {
      return fail("Invalid request origin.", 403);
    }

    assertSupabaseServerConfig();

    const scope = readCompanyScopedHeaders(request);
    let userId = scope?.userId ?? request.headers.get("x-user-id");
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
      return fail("Missing x-user-id header.", 401);
    }

    let authUserEmail: string | null = null;
    let authUserName: string | null = null;
    if (bearerToken) {
      const authResult = await supabaseServer.auth.getUser(bearerToken);
      authUserEmail = authResult.data.user?.email ?? null;
      authUserName =
        typeof authResult.data.user?.user_metadata?.full_name === "string"
          ? authResult.data.user.user_metadata.full_name
          : null;
    }

    const body = (await request.json()) as CompanyCreatePayload;
    if (!body.companyName || !body.industry || !body.size || !body.country || !body.selectedPlan) {
      return fail("Missing required onboarding fields.", 400);
    }
    const codeCandidate = normalizeReferralCode(body.referralCode) ?? normalizeReferralCode(body.couponCode);

    const resolvedReferral = await resolveReferral({
      userId,
      code: codeCandidate,
    });
    if (!resolvedReferral.ok) {
      return fail("Invalid referral/coupon code.", 400, resolvedReferral.error);
    }

    const { data: userRecord, error: userRecordError } = await supabaseServer
      .from("users")
      .select("id, company_id, email, full_name")
      .eq("id", userId)
      .maybeSingle();

    if (userRecordError) {
      return fail("Failed to resolve user profile.", 500, userRecordError.message);
    }

    if (!userRecord) {
      const bootstrapUserError = await upsertMissingUser(userId);
      if (bootstrapUserError) {
        return fail("Failed to bootstrap missing user profile.", 500, bootstrapUserError.message);
      }
    }

    let existingCompanyId = userRecord?.company_id ?? null;
    if (existingCompanyId) {
      const existingCompanyCheck = await supabaseServer
        .from("companies")
        .select("id")
        .eq("id", existingCompanyId)
        .maybeSingle();

      if (existingCompanyCheck.error) {
        return fail("Failed to verify existing company profile.", 500, existingCompanyCheck.error.message);
      }

      if (!existingCompanyCheck.data) {
        const clearStaleCompanyLink = await supabaseServer
          .from("users")
          .update({ company_id: null })
          .eq("id", userId);
        if (clearStaleCompanyLink.error) {
          return fail("Failed to repair stale workspace linkage.", 500, clearStaleCompanyLink.error.message);
        }
        existingCompanyId = null;
      }
    }

    if (existingCompanyId) {
      const existingCompanyResult = await updateCompanyRecord({
        companyId: existingCompanyId,
        companyName: body.companyName,
        industry: body.industry,
        size: body.size,
        country: body.country,
        selectedPlan: body.selectedPlan,
      });

      if (!existingCompanyResult.data) {
        return fail("Failed to update existing company profile.", 500, existingCompanyResult.errorMessage);
      }

      const existingCompany = normalizeCompanyRecord(existingCompanyResult.data, {
        companyName: body.companyName,
        selectedPlan: body.selectedPlan,
      });

      if (!existingCompany) {
        return fail("Failed to normalize company profile.", 500);
      }

      const onboardingUpdate = await upsertOnboardingProfile({
        userId,
        companyId: existingCompany.id,
        goals: body.businessGoals,
        referralSource: body.referralSource,
        referralCode: normalizeReferralCode(body.referralCode),
        couponCode: normalizeReferralCode(body.couponCode),
      });

      if (onboardingUpdate.error) {
        return fail("Company exists but onboarding profile update failed.", 500, onboardingUpdate.error.message);
      }

      const subscriptionResult = await ensureCompanySubscriptionRecord({
        companyId: existingCompany.id,
        planType: existingCompany.subscriptionPlan ?? body.selectedPlan,
        trialEndsAt: existingCompany.trialEndsAt,
      });
      if (!subscriptionResult.ok) {
        return fail("Company exists but subscription bootstrap failed.", 500, subscriptionResult.error);
      }

      const referralResult = await applyReferralIfValid({
        companyId: existingCompany.id,
        userId,
        referral: resolvedReferral.referral,
      });
      if (!referralResult.ok) {
        return fail("Failed to apply referral.", 500, referralResult.error);
      }

      return ok(toCompanyResponse(existingCompany));
    }

    const trialEnds = new Date();
    trialEnds.setDate(trialEnds.getDate() + FREE_TRIAL_DAYS);

    const companyResult = await createCompanyRecord({
      companyName: body.companyName,
      industry: body.industry,
      size: body.size,
      country: body.country,
      selectedPlan: body.selectedPlan,
      trialEndsAt: trialEnds.toISOString(),
    });

    if (!companyResult.data) {
      return fail("Failed to create company.", 500, companyResult.errorMessage);
    }

    const company = normalizeCompanyRecord(companyResult.data, {
      companyName: body.companyName,
      selectedPlan: body.selectedPlan,
      trialEndsAt: trialEnds.toISOString(),
    });

    if (!company) {
      return fail("Failed to normalize company profile.", 500);
    }

    const { error: userUpdateError } = await supabaseServer
      .from("users")
      .update({
        company_id: company.id,
      })
      .eq("id", userId);

    if (userUpdateError) {
      return fail("Company was created but user-company linkage failed.", 500, userUpdateError.message);
    }

    const onboardingCreate = await upsertOnboardingProfile({
      userId,
      companyId: company.id,
      goals: body.businessGoals,
      referralSource: body.referralSource,
      referralCode: normalizeReferralCode(body.referralCode),
      couponCode: normalizeReferralCode(body.couponCode),
    });

    if (onboardingCreate.error) {
      return fail("Company created but onboarding profile save failed.", 500, onboardingCreate.error.message);
    }

    const subscriptionResult = await ensureCompanySubscriptionRecord({
      companyId: company.id,
      planType: body.selectedPlan,
      trialEndsAt: company.trialEndsAt,
    });
    if (!subscriptionResult.ok) {
      return fail("Company created but subscription bootstrap failed.", 500, subscriptionResult.error);
    }

    const referralResult = await applyReferralIfValid({
      companyId: company.id,
      userId,
      referral: resolvedReferral.referral,
    });
    if (!referralResult.ok) {
      return fail("Company created but referral apply failed.", 500, referralResult.error);
    }

    void sendWorkspaceWelcomeEmail({
      userId,
      companyId: company.id,
      email: authUserEmail ?? (typeof userRecord?.email === "string" ? userRecord.email : null),
      fullName: authUserName ?? (typeof userRecord?.full_name === "string" ? userRecord.full_name : null),
    }).then((result) => {
      if (!result.ok) {
        console.error("[workspace-welcome-email]", result.error);
      }
    });

    return ok(toCompanyResponse(company), 201);
  } catch (error) {
    return fail("Unexpected error while creating company.", 500, String(error));
  }
}

