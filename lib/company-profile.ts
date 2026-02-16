type MaybeMessage = {
  message?: string | null;
};

function cleanMessage(error: unknown) {
  if (typeof error === "string") {
    return error.toLowerCase();
  }

  if (typeof error === "object" && error !== null) {
    return ((error as MaybeMessage).message ?? "").toLowerCase();
  }

  return "";
}

function includesAny(target: string, patterns: string[]) {
  return patterns.some((pattern) => target.includes(pattern));
}

function withoutUndefined<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined));
}

export function isCompaniesSchemaCacheError(error: unknown) {
  const normalized = cleanMessage(error);
  return normalized.includes("schema cache") && normalized.includes("companies");
}

export function isCompaniesCompatibilityRetryError(error: unknown) {
  const normalized = cleanMessage(error);

  if (normalized.length === 0) {
    return false;
  }

  if (isCompaniesSchemaCacheError(error)) {
    return true;
  }

  if (!normalized.includes("companies")) {
    return false;
  }

  return includesAny(normalized, [
    'null value in column "name"',
    'null value in column "plan_type"',
    'null value in column "plan"',
    'null value in column "trial_end_at"',
    'null value in column "trial_end"',
    "violates not-null constraint",
  ]);
}

export function buildCompanyCreatePayloadVariants(params: {
  companyName: string;
  industry: string;
  size: string;
  country: string;
  selectedPlan: string;
  trialEndsAt: string;
}) {
  const base = {
    industry: params.industry,
    size: params.size,
    country: params.country,
  };

  return [
    { ...base, name: params.companyName, plan_type: params.selectedPlan, trial_end_at: params.trialEndsAt },
    { ...base, company_name: params.companyName, subscription_plan: params.selectedPlan, trial_ends_at: params.trialEndsAt },
    { ...base, name: params.companyName, subscription_plan: params.selectedPlan, trial_ends_at: params.trialEndsAt },
    { ...base, name: params.companyName, plan_type: params.selectedPlan, trial_ends_at: params.trialEndsAt },
    { ...base, name: params.companyName, plan_type: params.selectedPlan, trial_end_at: params.trialEndsAt },
    { ...base, name: params.companyName, plan: params.selectedPlan, trial_end: params.trialEndsAt },
  ];
}

export function buildCompanyUpdatePayloadVariants(params: {
  companyName?: string;
  industry?: string;
  size?: string;
  country?: string;
  selectedPlan?: string;
}) {
  const base = withoutUndefined({
    industry: params.industry,
    size: params.size,
    country: params.country,
  });

  const variants = [
    withoutUndefined({
      ...base,
      company_name: params.companyName,
      subscription_plan: params.selectedPlan,
    }),
    withoutUndefined({
      ...base,
      name: params.companyName,
      subscription_plan: params.selectedPlan,
    }),
    withoutUndefined({
      ...base,
      name: params.companyName,
      plan_type: params.selectedPlan,
    }),
    withoutUndefined({
      ...base,
      name: params.companyName,
      plan: params.selectedPlan,
    }),
  ];

  return variants.filter((item) => Object.keys(item).length > 0);
}

export type NormalizedCompanyRecord = {
  id: string;
  companyName: string;
  subscriptionPlan: string | null;
  trialEndsAt: string | null;
};

export function normalizeCompanyRecord(
  row: Record<string, unknown> | null | undefined,
  fallback?: { companyName?: string; selectedPlan?: string; trialEndsAt?: string },
): NormalizedCompanyRecord | null {
  if (!row || typeof row !== "object") {
    return null;
  }

  const idValue = row.id;
  if (typeof idValue !== "string" || idValue.length === 0) {
    return null;
  }

  const companyName =
    (typeof row.company_name === "string" ? row.company_name : null) ??
    (typeof row.name === "string" ? row.name : null) ??
    fallback?.companyName ??
    "Workspace";

  const subscriptionPlan =
    (typeof row.subscription_plan === "string" ? row.subscription_plan : null) ??
    (typeof row.plan_type === "string" ? row.plan_type : null) ??
    (typeof row.plan === "string" ? row.plan : null) ??
    fallback?.selectedPlan ??
    null;

  const trialEndsAt =
    (typeof row.trial_ends_at === "string" ? row.trial_ends_at : null) ??
    (typeof row.trial_end_at === "string" ? row.trial_end_at : null) ??
    (typeof row.trial_end === "string" ? row.trial_end : null) ??
    fallback?.trialEndsAt ??
    null;

  return {
    id: idValue,
    companyName,
    subscriptionPlan,
    trialEndsAt,
  };
}
