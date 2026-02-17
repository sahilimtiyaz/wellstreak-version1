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

export async function loadClientCompanyContext(): Promise<ClientCompanyContext | null> {
  const { data: sessionData } = await supabase.auth.getSession();
  const sessionUser = sessionData.session?.user ?? null;
  if (!sessionUser) {
    return null;
  }

  const userResult = await supabase.auth.getUser();
  const authUser = userResult.data.user ?? sessionUser;
  let profile = await fetchProfile(authUser.id);

  if (!profile && authUser.email) {
    await bootstrapUserProfile({
      id: authUser.id,
      email: authUser.email,
      fullName:
        typeof authUser.user_metadata?.full_name === "string"
          ? authUser.user_metadata.full_name
          : fallbackName(authUser.email),
    });
    profile = await fetchProfile(authUser.id);
  }

  return {
    userId: authUser.id,
    companyId: profile?.company_id ?? null,
    fullName: profile?.full_name ?? fallbackName(authUser.email),
    role: profile?.role ?? "owner",
  };
}
