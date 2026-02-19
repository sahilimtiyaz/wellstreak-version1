"use client";

import { supabase } from "@/lib/supabase";

export type ClientCompanyContext = {
  userId: string;
  companyId: string | null;
  fullName: string | null;
  role: "owner" | "admin" | "member" | "super_admin" | null;
  emailVerified: boolean;
  subscriptionStatus: string | null;
};

const CONTEXT_CACHE_MS = 30_000;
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

  return apiResponse.ok;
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

  if (authUser.email) {
    await bootstrapUserProfile({
      id: authUser.id,
      email: authUser.email,
      fullName: resolvedFullName,
    });
  }

  const bootstrap = await bootstrapWorkspace({
    userId: authUser.id,
    email: authUser.email ?? null,
    fullName: resolvedFullName,
    restoreOnly: true,
  });
  const companyId = bootstrap?.companyId ?? null;
  let subscriptionStatus: string | null = bootstrap?.subscriptionStatus ?? null;

  if (!subscriptionStatus && companyId) {
    subscriptionStatus = await fetchSubscriptionStatus(companyId);
  }

  return {
    userId: authUser.id,
    companyId,
    fullName: resolvedFullName,
    role: "owner",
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
