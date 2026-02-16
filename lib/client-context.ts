"use client";

import { supabase } from "@/lib/supabase";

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

export async function loadClientCompanyContext(): Promise<ClientCompanyContext | null> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("users")
    .select("company_id, full_name, role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (!profile && authData.user.email) {
    await fetch("/api/users/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: authData.user.id,
        email: authData.user.email,
        fullName:
          typeof authData.user.user_metadata?.full_name === "string"
            ? authData.user.user_metadata.full_name
            : fallbackName(authData.user.email),
        role: "owner",
      }),
    });
  }

  return {
    userId: authData.user.id,
    companyId: profile?.company_id ?? null,
    fullName: profile?.full_name ?? fallbackName(authData.user.email),
    role: profile?.role ?? "owner",
  };
}
