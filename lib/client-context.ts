"use client";

import { supabase } from "@/lib/supabase";
import { buildUserProfilePayload, isUsersEmailColumnMissing } from "@/lib/user-profile";

export type ClientCompanyContext = {
  userId: string;
  companyId: string | null;
  fullName: string | null;
  role: "owner" | "admin" | "member" | "super_admin" | null;
  emailVerified: boolean;
  subscriptionStatus: string | null;
};

const CONTEXT_CACHE_MS = 8_000;
let cachedContext: ClientCompanyContext | null | undefined;
let cachedAt = 0;
let inFlightContextPromise: Promise<ClientCompanyContext | null> | null = null;

function fallbackName(email?: string | null) {
  if (!email) {
    return "Workspace Owner";
  }
  return email.split("@")[0];
}

async function bootstrapUserProfile(params: { id: string; email: string; fullName: string }) {
  const apiResponse = await fetch("/api/users/create", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-user-id": params.id },
    body: JSON.stringify({
      id: params.id,
      email: params.email,
      fullName: params.fullName,
      role: "owner",
    }),
  });

  if (apiResponse.ok) {
    return;
  }

  // Fallback for cases where server envs are misconfigured but client DB access is allowed.
  const withEmail = await supabase.from("users").upsert(
    buildUserProfilePayload({
      id: params.id,
      email: params.email,
      fullName: params.fullName,
      role: "owner",
      includeEmail: true,
    }),
    { onConflict: "id" },
  );

  if (withEmail.error && isUsersEmailColumnMissing(withEmail.error)) {
    await supabase.from("users").upsert(
      buildUserProfilePayload({
        id: params.id,
        fullName: params.fullName,
        role: "owner",
        includeEmail: false,
      }),
      { onConflict: "id" },
    );
  }
}

async function fetchProfile(userId: string) {
  const result = await supabase
    .from("users")
    .select("company_id, full_name, role")
    .eq("id", userId)
    .maybeSingle();

  if (!result.error) {
    return result.data ?? null;
  }

  // Retry once for transient schema cache refresh windows after migrations.
  const retry = await supabase
    .from("users")
    .select("company_id, full_name, role")
    .eq("id", userId)
    .maybeSingle();

  return retry.data ?? null;
}

async function recoverCompanyIdFromOnboarding(userId: string) {
  const lookup = await supabase
    .from("onboarding_profiles")
    .select("company_id, completed_at, created_at")
    .eq("user_id", userId)
    .not("company_id", "is", null)
    .order("completed_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(5);

  if (lookup.error) {
    return null;
  }

  for (const row of lookup.data ?? []) {
    const companyId = typeof row.company_id === "string" ? row.company_id : null;
    if (!companyId) {
      continue;
    }
    const exists = await companyExists(companyId);
    if (!exists) {
      continue;
    }
    const relink = await supabase.from("users").update({ company_id: companyId }).eq("id", userId);
    if (!relink.error) {
      return companyId;
    }
  }

  return null;
}

async function fetchSubscriptionStatus(companyId: string) {
  const result = await supabase
    .from("subscriptions")
    .select("status")
    .eq("company_id", companyId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (result.error) {
    return null;
  }
  return typeof result.data?.status === "string" ? result.data.status : null;
}

async function companyExists(companyId: string) {
  const result = await supabase
    .from("companies")
    .select("id")
    .eq("id", companyId)
    .maybeSingle();

  if (!result.error) {
    return Boolean(result.data?.id);
  }

  const retry = await supabase
    .from("companies")
    .select("id")
    .eq("id", companyId)
    .maybeSingle();

  return Boolean(retry.data?.id);
}

async function bootstrapWorkspace(params: {
  userId: string;
  email: string | null;
  fullName: string;
  restoreOnly?: boolean;
}) {
  const response = await fetch("/api/company/bootstrap", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-user-id": params.userId,
    },
    body: JSON.stringify({
      userId: params.userId,
      email: params.email ?? undefined,
      fullName: params.fullName,
      restoreOnly: params.restoreOnly ?? true,
    }),
  });

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json().catch(() => null)) as
    | { data?: { companyId?: string; subscriptionStatus?: string } }
    | null;
  return {
    companyId: payload?.data?.companyId ?? null,
    subscriptionStatus: payload?.data?.subscriptionStatus ?? null,
  };
}

async function loadClientCompanyContextUncached(): Promise<ClientCompanyContext | null> {
  const { data: sessionData } = await supabase.auth.getSession();
  const sessionUser = sessionData.session?.user ?? null;
  if (!sessionUser) {
    return null;
  }

  const userResult = await supabase.auth.getUser();
  const authUser = userResult.data.user ?? sessionUser;
  const emailVerified = Boolean(authUser.email_confirmed_at);
  const resolvedFullName =
    typeof authUser.user_metadata?.full_name === "string"
      ? authUser.user_metadata.full_name
      : fallbackName(authUser.email);

  let profile = await fetchProfile(authUser.id);

  if (!profile && authUser.email) {
    await bootstrapUserProfile({
      id: authUser.id,
      email: authUser.email,
      fullName: resolvedFullName,
    });
    profile = await fetchProfile(authUser.id);
  }

  let companyId = profile?.company_id ?? null;
  let subscriptionStatus: string | null = null;

  if (companyId) {
    const exists = await companyExists(companyId);
    if (!exists) {
      companyId = null;
    }
  }

  if (!companyId) {
    const recoveredCompanyId = await recoverCompanyIdFromOnboarding(authUser.id);
    if (recoveredCompanyId) {
      companyId = recoveredCompanyId;
      profile = await fetchProfile(authUser.id);
    }
  }

  if (!companyId) {
    const bootstrap = await bootstrapWorkspace({
      userId: authUser.id,
      email: authUser.email ?? null,
      fullName: resolvedFullName,
      restoreOnly: true,
    });
    companyId = bootstrap?.companyId ?? null;
    subscriptionStatus = bootstrap?.subscriptionStatus ?? null;
    if (companyId) {
      profile = await fetchProfile(authUser.id);
    }
  }

  if (!subscriptionStatus && companyId) {
    subscriptionStatus = await fetchSubscriptionStatus(companyId);
  }

  return {
    userId: authUser.id,
    companyId,
    fullName: profile?.full_name ?? resolvedFullName,
    role: profile?.role ?? "owner",
    emailVerified,
    subscriptionStatus,
  };
}

export function invalidateClientCompanyContextCache() {
  cachedContext = undefined;
  cachedAt = 0;
  inFlightContextPromise = null;
}

export async function loadClientCompanyContext(options?: { forceRefresh?: boolean }): Promise<ClientCompanyContext | null> {
  const forceRefresh = options?.forceRefresh ?? false;
  const now = Date.now();

  if (!forceRefresh && cachedContext !== undefined && now - cachedAt < CONTEXT_CACHE_MS) {
    return cachedContext;
  }

  if (inFlightContextPromise) {
    return inFlightContextPromise;
  }

  inFlightContextPromise = loadClientCompanyContextUncached()
    .then((context) => {
      if (context) {
        cachedContext = context;
        cachedAt = Date.now();
      } else {
        cachedContext = undefined;
        cachedAt = 0;
      }
      inFlightContextPromise = null;
      return context;
    })
    .catch((error) => {
      inFlightContextPromise = null;
      throw error;
    });

  return inFlightContextPromise;
}
