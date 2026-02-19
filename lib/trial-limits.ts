import {
  TRIAL_MAX_ACTIVE_INTEGRATIONS,
  TRIAL_MAX_AI_EMPLOYEES,
  TRIAL_MAX_CHANNELS_PER_EMPLOYEE,
} from "@/lib/constants";
import type { IntegrationPlatform } from "@/lib/types";
import { supabaseServer } from "@/lib/supabase-server";

type TrialCheck = {
  ok: boolean;
  status?: number;
  message?: string;
};

type TrialState = {
  isTrial: boolean;
};

type SubscriptionRow = {
  status: string | null;
  trial_ends_at: string | null;
};

function isActiveTrial(subscription: SubscriptionRow | null) {
  if (!subscription || subscription.status !== "trial") {
    return false;
  }
  if (!subscription.trial_ends_at) {
    return true;
  }
  return new Date(subscription.trial_ends_at).getTime() > Date.now();
}

export async function getCompanyTrialState(companyId: string): Promise<TrialState> {
  const subscription = await supabaseServer
    .from("subscriptions")
    .select("status, trial_ends_at")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (subscription.error) {
    return { isTrial: false };
  }

  return {
    isTrial: isActiveTrial((subscription.data ?? null) as SubscriptionRow | null),
  };
}

export async function enforceTrialAgentLimits(params: {
  companyId: string;
  requestedChannels: number;
}): Promise<TrialCheck> {
  const trial = await getCompanyTrialState(params.companyId);
  if (!trial.isTrial) {
    return { ok: true };
  }

  if (params.requestedChannels > TRIAL_MAX_CHANNELS_PER_EMPLOYEE) {
    return {
      ok: false,
      status: 403,
      message: `Trial plan supports up to ${TRIAL_MAX_CHANNELS_PER_EMPLOYEE} channels per AI employee.`,
    };
  }

  const countResult = await supabaseServer
    .from("ai_agents")
    .select("id", { count: "exact", head: true })
    .eq("company_id", params.companyId)
    .eq("is_active", true);

  if (countResult.error) {
    return {
      ok: false,
      status: 500,
      message: "Failed to validate trial employee limits.",
    };
  }

  const totalEmployees = countResult.count ?? 0;
  if (totalEmployees >= TRIAL_MAX_AI_EMPLOYEES) {
    return {
      ok: false,
      status: 403,
      message: `Trial plan allows only ${TRIAL_MAX_AI_EMPLOYEES} AI employee. Upgrade to hire more.`,
    };
  }

  return { ok: true };
}

export async function enforceTrialIntegrationActivation(params: {
  companyId: string;
  platform: IntegrationPlatform;
  shouldActivate: boolean;
}): Promise<TrialCheck> {
  if (!params.shouldActivate) {
    return { ok: true };
  }

  const trial = await getCompanyTrialState(params.companyId);
  if (!trial.isTrial) {
    return { ok: true };
  }

  const integrationsResult = await supabaseServer
    .from("integrations")
    .select("platform, is_active")
    .eq("company_id", params.companyId);

  if (integrationsResult.error) {
    return {
      ok: false,
      status: 500,
      message: "Failed to validate trial integration limits.",
    };
  }

  const rows = integrationsResult.data ?? [];
  const current = rows.find((item) => item.platform === params.platform);
  if (current?.is_active) {
    return { ok: true };
  }

  const activeCount = rows.filter((item) => item.is_active).length;
  if (activeCount >= TRIAL_MAX_ACTIVE_INTEGRATIONS) {
    return {
      ok: false,
      status: 403,
      message: `Trial plan supports up to ${TRIAL_MAX_ACTIVE_INTEGRATIONS} active integrations.`,
    };
  }

  return { ok: true };
}
