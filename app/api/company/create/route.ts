import { fail, ok, readCompanyScopedHeaders } from "@/lib/api";
import {
  buildCompanyCreatePayloadVariants,
  buildCompanyUpdatePayloadVariants,
  isCompaniesCompatibilityRetryError,
  normalizeCompanyRecord,
} from "@/lib/company-profile";
import { FREE_TRIAL_DAYS } from "@/lib/constants";
import { isOnboardingProfilesMissing } from "@/lib/onboarding-profile";
import { isSameOriginRequest } from "@/lib/security";
import { ensureCompanySubscriptionRecord } from "@/lib/subscription";
import { assertSupabaseServerConfig, supabaseServer } from "@/lib/supabase-server";
import { buildUserProfilePayload, isUsersEmailColumnMissing } from "@/lib/user-profile";

type CompanyCreatePayload = {
  companyName: string;
  industry: string;
  size: string;
  country: string;
  businessGoals: string[];
  referralSource?: string;
  selectedPlan: string;
};

type CompanyRow = Record<string, unknown>;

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

async function upsertMissingUser(userId: string) {
  const withEmail = await supabaseServer.from("users").upsert(
    buildUserProfilePayload({
      id: userId,
      email: `${userId}@wellstreak.local`,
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
}) {
  const attempt = await supabaseServer.from("onboarding_profiles").upsert({
    user_id: params.userId,
    company_id: params.companyId,
    goals: params.goals,
    referral_source: params.referralSource ?? null,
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
    const userId = scope?.userId ?? request.headers.get("x-user-id");
    if (!userId) {
      return fail("Missing x-user-id header.", 401);
    }

    const body = (await request.json()) as CompanyCreatePayload;
    if (!body.companyName || !body.industry || !body.size || !body.country || !body.selectedPlan) {
      return fail("Missing required onboarding fields.", 400);
    }

    const { data: userRecord, error: userRecordError } = await supabaseServer
      .from("users")
      .select("id, company_id")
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

    return ok(toCompanyResponse(company), 201);
  } catch (error) {
    return fail("Unexpected error while creating company.", 500, String(error));
  }
}
