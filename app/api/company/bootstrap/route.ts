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

type BootstrapPayload = {
  userId?: string;
  email?: string;
  fullName?: string;
  companyName?: string;
  selectedPlan?: string;
};

async function ensureUser(params: { userId: string; email?: string; fullName?: string }) {
  const email = params.email?.trim() || `${params.userId}@wellstreak.local`;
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
    const userId = body.userId ?? request.headers.get("x-user-id") ?? "";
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
    const selectedPlan = body.selectedPlan ?? "single_monthly";

    const linkCompanyToUser = async (targetCompanyId: string) => {
      const { error: linkError } = await supabaseServer
        .from("users")
        .update({ company_id: targetCompanyId })
        .eq("id", userId);
      return linkError;
    };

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

    return ok({
      userId,
      companyId,
      createdCompany,
      subscriptionStatus: subscriptionResult.record?.status ?? "trial",
      trialEndsAt: subscriptionResult.record?.trial_ends_at ?? trialEndsAt,
    });
  } catch (error) {
    return fail("Unexpected error during workspace bootstrap.", 500, String(error));
  }
}
