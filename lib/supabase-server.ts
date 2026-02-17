import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
export const hasSupabaseServerConfig = Boolean(supabaseUrl && supabaseServiceRoleKey);

if (!hasSupabaseServerConfig && process.env.NODE_ENV !== "production") {
  console.warn("Supabase server env vars are missing. API routes cannot access DB securely.");
}

export const supabaseServer = createClient(
  hasSupabaseServerConfig ? supabaseUrl : "https://placeholder.supabase.co",
  hasSupabaseServerConfig ? supabaseServiceRoleKey : "placeholder-service-role-key",
  {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
},
);

export function assertSupabaseServerConfig() {
  if (!hasSupabaseServerConfig) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  }
}
