"use client";

import { supabase } from "@/lib/supabase";

export type ClientCompanyContext = {
  userId: string;
  companyId: string | null;
  fullName: string | null;
  role: "owner" | "admin" | "member" | null;
};

export async function loadClientCompanyContext(): Promise<ClientCompanyContext | null> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("users")
    .select("company_id, full_name, role")
    .eq("id", authData.user.id)
    .single();

  return {
    userId: authData.user.id,
    companyId: profile?.company_id ?? null,
    fullName: profile?.full_name ?? null,
    role: profile?.role ?? null,
  };
}
