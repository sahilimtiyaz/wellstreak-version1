"use client";

import { supabase } from "@/lib/supabase";
import { buildUserProfilePayload, isUsersEmailColumnMissing } from "@/lib/user-profile";

export type ClientCompanyContext = {
  userId: string;
  companyId: string | null;
  fullName: string | null;
  role: "owner" | "admin" | "member" | null;
};

function fallbackName(email?: string | null) {
  if (!email) {
    return "Workspace Owner";
  }
  return email.split("@")[0];
}

async function bootstrapUserProfile(params: { id: string; email: string; fullName: string }) {
  const apiResponse = await fetch("/api/users/create", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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

export async function loadClientCompanyContext(): Promise<ClientCompanyContext | null> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return null;
  }

  let { data: profile } = await supabase
    .from("users")
    .select("company_id, full_name, role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (!profile && authData.user.email) {
    await bootstrapUserProfile({
      id: authData.user.id,
      email: authData.user.email,
      fullName:
        typeof authData.user.user_metadata?.full_name === "string"
          ? authData.user.user_metadata.full_name
          : fallbackName(authData.user.email),
    });

    const refetch = await supabase
      .from("users")
      .select("company_id, full_name, role")
      .eq("id", authData.user.id)
      .maybeSingle();
    profile = refetch.data ?? null;
  }

  return {
    userId: authData.user.id,
    companyId: profile?.company_id ?? null,
    fullName: profile?.full_name ?? fallbackName(authData.user.email),
    role: profile?.role ?? "owner",
  };
}
